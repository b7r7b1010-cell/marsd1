import { createClient } from '@supabase/supabase-js';
import { CLOUD_CONFIG } from '../utils/config';
import type {
  EmailLogEntry,
  LeaderboardEntry,
  ObservatoryKpis,
  ObservatorySettings,
  QuestionItem,
  RetryQueueItem,
  TrapStat,
  VisitRecord,
} from '../types';

export const supabase = createClient(CLOUD_CONFIG.supabaseUrl, CLOUD_CONFIG.supabaseAnonKey, {
  auth: {
    persistSession: false, // Zero localStorage policy for kiosk privacy
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});

export interface PublicStats {
  total_visits: number;
  diag_count: number;
  speed_count: number;
  top_trap: string | null;
}

export async function fetchPublicStats(): Promise<PublicStats> {
  try {
    const { data, error } = await supabase.rpc('get_public_stats');
    if (error || !data) {
      return { total_visits: 0, diag_count: 0, speed_count: 0, top_trap: null };
    }
    return {
      total_visits: Number(data.total_visits ?? 0),
      diag_count: Number(data.diag_count ?? 0),
      speed_count: Number(data.speed_count ?? 0),
      top_trap: data.top_trap ? String(data.top_trap) : null,
    };
  } catch {
    return { total_visits: 0, diag_count: 0, speed_count: 0, top_trap: null };
  }
}

export async function fetchTopTraps(): Promise<TrapStat[]> {
  try {
    const { data, error } = await supabase
      .from('mistake_traps')
      .select('trap_name, hit_count')
      .order('hit_count', { ascending: false })
      .limit(12);
    if (error || !data) return [];
    return data as TrapStat[];
  } catch {
    return [];
  }
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  try {
    const { data, error } = await supabase
      .from('speed_leaderboard')
      .select('id, nickname, grade, score, avg_sec, is_demo, created_at')
      .order('score', { ascending: false })
      .order('avg_sec', { ascending: true })
      .limit(10);
    if (error || !data) return [];
    return data as LeaderboardEntry[];
  } catch {
    return [];
  }
}

export async function fetchCustomQuestions(): Promise<QuestionItem[]> {
  try {
    const { data, error } = await supabase
      .from('custom_questions')
      .select('*')
      .order('created_at', { ascending: false });
    if (error || !data) return [];
    return data.map((row) => ({
      id: `custom_${row.id}`,
      track: (row.track === 'qudurat' || row.track === 'tahsili' ? row.track : 'mufakkir') as QuestionItem['track'],
      category: (row.category || 'quant') as QuestionItem['category'],
      skill: String(row.skill || 'عامة'),
      difficulty: (row.difficulty === 'سهل' || row.difficulty === 'متقدم' ? row.difficulty : 'متوسط') as QuestionItem['difficulty'],
      source: 'بنك المدرسة السحابي',
      prompt: String(row.prompt || ''),
      options: (Array.isArray(row.options) && row.options.length === 4
        ? row.options.map(String)
        : ['أ', 'ب', 'ج', 'د']) as [string, string, string, string],
      correct: ([0, 1, 2, 3].includes(Number(row.correct)) ? Number(row.correct) : 0) as 0 | 1 | 2 | 3,
      trap: String(row.trap || 'التسرع في القراءة'),
      explanation: String(row.explanation || ''),
      wrongReasons: Array.isArray(row.wrong_reasons) ? row.wrong_reasons.map(String) : undefined,
      standardTimeSec: Number(row.standard_time_sec || 60),
    }));
  } catch {
    return [];
  }
}

export async function recordVisitCloud(payload: {
  name: string;
  code: string;
  grade: string;
  classSection?: string;
  service: string;
  scoreNum?: number | null;
  scoreLabel?: string;
  traps?: string;
  isDemo?: boolean;
}): Promise<boolean> {
  // Try v11 signature first, fall back to v10 signature if migration not yet applied
  const { error } = await supabase.rpc('record_visit', {
    p_name: payload.name || 'زائر',
    p_code: payload.code || '',
    p_grade: payload.grade || '',
    p_service: payload.service,
    p_score_num: payload.scoreNum ?? null,
    p_score_label: payload.scoreLabel ?? '',
    p_traps: payload.traps ?? '',
    p_is_demo: Boolean(payload.isDemo),
  });
  return !error;
}

export async function submitSpeedScoreCloud(payload: {
  nickname: string;
  grade: string;
  score: number;
  avgSec: number;
  isDemo?: boolean;
}): Promise<boolean> {
  const { error } = await supabase.rpc('submit_speed_score', {
    p_nickname: payload.nickname.trim().slice(0, 40) || 'متسابق',
    p_grade: payload.grade,
    p_score: Math.max(0, Math.min(60, Math.round(payload.score))),
    p_avg_sec: Math.max(0.8, Math.min(60, Number(payload.avgSec.toFixed(2)))),
    p_is_demo: Boolean(payload.isDemo),
  });
  return !error;
}

export async function incrementTrapCloud(trapName: string): Promise<boolean> {
  if (!trapName.trim()) return false;
  const { error } = await supabase.rpc('increment_trap', { p_trap_name: trapName.trim() });
  return !error;
}

export async function logEmailDispatchCloud(payload: {
  name: string;
  grade: string;
  email: string;
  folders: string;
  status: 'delivered' | 'queued_unverified' | 'failed';
  detail: string;
}): Promise<boolean> {
  const { error } = await supabase.rpc('log_email_dispatch', {
    p_name: payload.name,
    p_grade: payload.grade,
    p_email: payload.email,
    p_folders: payload.folders,
    p_status: payload.status,
    p_detail: payload.detail,
  });
  return !error;
}

export async function getStudentChecklistCloud(
  code: string,
  pinHash?: string | null
): Promise<{ checkedIds: string[]; ok: boolean; pinMismatch?: boolean; pinRequired?: boolean }> {
  if (!code.trim()) return { checkedIds: [], ok: true };
  try {
    let { data, error } = await supabase.rpc('get_student_checklist', {
      p_code: code.trim(),
      p_pin_hash: pinHash || null,
    });
    if (error && /function .* does not exist|Could not find the function/i.test(error.message || '')) {
      const fallback = await supabase.rpc('get_student_checklist', { p_code: code.trim() });
      data = fallback.data;
      error = fallback.error;
    }
    if (error || !data) {
      if (error && /PIN_MISMATCH/i.test(error.message || '')) {
        return { checkedIds: [], ok: false, pinMismatch: true };
      }
      if (error && /PIN_REQUIRED/i.test(error.message || '')) {
        return { checkedIds: [], ok: false, pinRequired: true };
      }
      return { checkedIds: [], ok: false };
    }
    if (typeof data === 'object' && !Array.isArray(data) && (data as { error?: string }).error) {
      const errCode = String((data as { error?: string }).error);
      if (errCode === 'PIN_MISMATCH') return { checkedIds: [], ok: false, pinMismatch: true };
      if (errCode === 'PIN_REQUIRED') return { checkedIds: [], ok: false, pinRequired: true };
    }
    const arr = Array.isArray(data)
      ? data
      : Array.isArray(data?.checked_ids)
        ? data.checked_ids
        : [];
    return { checkedIds: arr.map(String), ok: true };
  } catch {
    return { checkedIds: [], ok: false };
  }
}

export async function upsertStudentChecklistCloud(
  code: string,
  checkedIds: string[],
  opts?: { pinHash?: string | null; classSection?: string }
): Promise<{ ok: boolean; pinMismatch?: boolean }> {
  if (!code.trim()) return { ok: false };
  try {
    let { data, error } = await supabase.rpc('upsert_student_checklist', {
      p_code: code.trim(),
      p_checked: checkedIds,
      p_pin_hash: opts?.pinHash || null,
      p_class_section: opts?.classSection || '',
    });
    if (error && /function .* does not exist|Could not find the function/i.test(error.message || '')) {
      const fallback = await supabase.rpc('upsert_student_checklist', {
        p_code: code.trim(),
        p_checked: checkedIds,
      });
      data = fallback.data;
      error = fallback.error;
    }
    if (error) {
      return { ok: false, pinMismatch: /PIN_MISMATCH/i.test(error.message || '') };
    }
    if (data && typeof data === 'object' && (data as { error?: string }).error === 'PIN_MISMATCH') {
      return { ok: false, pinMismatch: true };
    }
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function createSharedReportCloud(payload: {
  token: string;
  studentName: string;
  grade: string;
  classSection: string;
  scoreNum: number;
  skillBreakdown: Record<string, unknown>;
  sevenDayPlan: { day: string; focus: string; task: string }[];
  traps: string[];
}): Promise<boolean> {
  try {
    const { error } = await supabase.rpc('create_shared_report', {
      p_token: payload.token,
      p_student_name: payload.studentName,
      p_grade: payload.grade,
      p_class_section: payload.classSection,
      p_score_num: payload.scoreNum,
      p_skill_breakdown: payload.skillBreakdown,
      p_seven_day_plan: payload.sevenDayPlan,
      p_traps: payload.traps,
    });
    return !error;
  } catch {
    return false;
  }
}

export async function fetchSharedReportCloud(token: string) {
  try {
    const { data, error } = await supabase.rpc('get_shared_report', { p_token: token });
    if (error || !data) return null;
    return data as {
      student_name: string;
      grade: string;
      class_section?: string;
      score_num: number;
      skill_breakdown: Record<string, { correct: number; total: number; percent: number }>;
      seven_day_plan: { day: string; focus: string; task: string }[];
      traps: string[];
      created_at?: string;
      expires_at?: string;
    };
  } catch {
    return null;
  }
}

export async function fetchPublicSettings(): Promise<ObservatorySettings | null> {
  try {
    const { data, error } = await supabase
      .from('observatory_settings')
      .select('id, prod_qr_url, demo_mode, bags_json, updated_at')
      .eq('id', 'main')
      .maybeSingle();
    if (error || !data) return null;
    return data as ObservatorySettings;
  } catch {
    return null;
  }
}

export async function fetchAdminSettings(): Promise<ObservatorySettings | null> {
  try {
    const { data, error } = await supabase
      .from('observatory_settings')
      .select('*')
      .eq('id', 'main')
      .maybeSingle();
    if (error || !data) return null;
    return data as ObservatorySettings;
  } catch {
    return null;
  }
}

export async function updateAdminSettings(patch: Partial<ObservatorySettings>): Promise<boolean> {
  const { error } = await supabase
    .from('observatory_settings')
    .upsert({ id: 'main', ...patch, updated_at: new Date().toISOString() });
  return !error;
}

export async function fetchAdminKpis(includeDemo: boolean): Promise<ObservatoryKpis | null> {
  const { data, error } = await supabase.rpc('get_observatory_kpis', {
    p_include_demo: includeDemo,
  });
  if (error || !data) return null;
  return data as ObservatoryKpis;
}

export async function fetchVisitsPage(params: {
  page: number;
  pageSize: number;
  search?: string;
  grade?: string;
  includeDemo?: boolean;
}): Promise<{ rows: VisitRecord[]; count: number }> {
  const from = params.page * params.pageSize;
  const to = from + params.pageSize - 1;
  let query = supabase
    .from('observatory_visits')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (!params.includeDemo) {
    query = query.eq('is_demo', false);
  }
  if (params.grade && params.grade !== 'all') {
    query = query.eq('grade', params.grade);
  }
  if (params.search && params.search.trim()) {
    const term = params.search.trim().replace(/[%,]/g, '');
    query = query.or(`student_name.ilike.%${term}%,service.ilike.%${term}%,traps.ilike.%${term}%`);
  }

  const { data, count, error } = await query;
  if (error || !data) return { rows: [], count: 0 };
  return { rows: data as VisitRecord[], count: count ?? data.length };
}

export async function deleteVisitRecord(id: string): Promise<boolean> {
  const { error } = await supabase.from('observatory_visits').delete().eq('id', id);
  return !error;
}

export async function fetchEmailLogs(): Promise<EmailLogEntry[]> {
  const { data, error } = await supabase
    .from('email_dispatch_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error || !data) return [];
  return data as EmailLogEntry[];
}

export interface InsertQuestionsResult {
  ok: boolean;
  count: number;
  error?: string;
}

export async function insertCustomQuestionsBulk(rows: {
  track: string;
  category: string;
  skill: string;
  difficulty: string;
  prompt: string;
  options: string[];
  correct: number;
  trap: string;
  explanation: string;
}[]): Promise<InsertQuestionsResult> {
  if (rows.length === 0) return { ok: true, count: 0 };
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData?.session) {
    return {
      ok: false,
      count: 0,
      error: 'انتهت جلسة تسجيل دخول المشرف في المتصفح. سجّل الخروج ثم ادخل مجدداً.',
    };
  }

  let insertedCount = 0;
  let lastError: string | undefined;
  const chunkSize = 50;

  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const { error } = await supabase.from('custom_questions').insert(chunk);
    if (error) {
      lastError = error.message || error.code || 'رفضت قاعدة البيانات عملية الإدراج.';
      // Fallback row-by-row for this chunk so valid rows still succeed and exact error is captured
      for (const row of chunk) {
        const { error: rowErr } = await supabase.from('custom_questions').insert([row]);
        if (!rowErr) insertedCount++;
        else lastError = rowErr.message || rowErr.code || lastError;
      }
    } else {
      insertedCount += chunk.length;
    }
  }

  return {
    ok: insertedCount > 0,
    count: insertedCount,
    error: insertedCount < rows.length ? lastError : undefined,
  };
}

export async function insertCustomQuestion(q: {
  track: string;
  category: string;
  skill: string;
  difficulty: string;
  prompt: string;
  options: string[];
  correct: number;
  trap: string;
  explanation: string;
}): Promise<boolean> {
  const res = await insertCustomQuestionsBulk([q]);
  return res.ok;
}

export async function deleteCustomQuestion(id: string): Promise<boolean> {
  const cleanId = id.replace(/^custom_/, '');
  const { error } = await supabase.from('custom_questions').delete().eq('id', cleanId);
  return !error;
}

export async function flushRetryQueueItem(item: RetryQueueItem): Promise<boolean> {
  try {
    if (item.type === 'visit') {
      return await recordVisitCloud(item.payload as Parameters<typeof recordVisitCloud>[0]);
    }
    if (item.type === 'speed') {
      return await submitSpeedScoreCloud(item.payload as Parameters<typeof submitSpeedScoreCloud>[0]);
    }
    if (item.type === 'trap') {
      return await incrementTrapCloud(String(item.payload.trapName || ''));
    }
    if (item.type === 'email_log') {
      return await logEmailDispatchCloud(item.payload as Parameters<typeof logEmailDispatchCloud>[0]);
    }
    if (item.type === 'checklist') {
      const res = await upsertStudentChecklistCloud(
        String(item.payload.code || ''),
        Array.isArray(item.payload.checkedIds) ? item.payload.checkedIds.map(String) : []
      );
      return res.ok;
    }
    return true;
  } catch {
    return false;
  }
}

export async function checkCloudHealth(): Promise<{ ok: boolean; latencyMs: number }> {
  const t0 = performance.now();
  try {
    const { error } = await supabase.rpc('get_public_stats');
    return { ok: !error, latencyMs: Math.round(performance.now() - t0) };
  } catch {
    return { ok: false, latencyMs: Math.round(performance.now() - t0) };
  }
}
