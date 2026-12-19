import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { QRCodeSVG } from 'qrcode.react';
import {
  Lock,
  LogOut,
  Download,
  Printer,
  Sparkles,
  Upload,
  Image as ImageIcon,
  RefreshCw,
  Trash2,
  Loader2,
  CheckCircle2,
  Activity,
  FileCode2,
} from 'lucide-react';
import {
  checkCloudHealth,
  deleteCustomQuestion,
  deleteVisitRecord,
  fetchAdminKpis,
  fetchAdminSettings,
  fetchCustomQuestions,
  fetchEmailLogs,
  fetchTopTraps,
  fetchVisitsPage,
  insertCustomQuestionsBulk,
  supabase,
  updateAdminSettings,
} from '../services/supabase';
import { requestExecutiveMemo, requestExtractQuestion } from '../services/ai';
import { dispatchBagEmail } from '../services/mailer';
import { useAppStore } from '../store/useAppStore';
import { GRADES } from '../utils/config';
import {
  downloadQuestionsTemplateExcel,
  exportCsvWithBom,
  parseQuestionsCsv,
  parseQuestionsExcel,
} from '../utils/logic';
import { MathText } from '../components/MathText';
import { ConfirmModal } from '../components/ToastHost';
import type { ObservatoryKpis, QuestionItem } from '../types';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend);

type AdminTab = 'overview' | 'records' | 'bank' | 'mail' | 'settings';

const SANDBOX_KPIS: ObservatoryKpis = {
  total_visits: 184,
  diag_count: 96,
  avg_score: 74.6,
  early_alerts: 11,
  histogram: [8, 17, 36, 35],
  grades: { 'الأول الثانوي': 68.4, 'الثاني الثانوي': 73.1, 'الثالث الثانوي': 79.2 },
  class_sections: {
    '3/1': { avg: 82.4, count: 18 },
    '3/2': { avg: 77.8, count: 21 },
    '2/1': { avg: 74.1, count: 19 },
    '1/1': { avg: 68.9, count: 14 },
  },
  peak_hours: { '8': 14, '9': 28, '10': 35, '11': 24, '12': 19, '16': 16, '20': 29 },
  pre_post_delta: 12.4,
  repeat_students: 27,
};

export function AdminView() {
  const isAdminAuthed = useAppStore((s) => s.isAdminAuthed);
  const adminEmail = useAppStore((s) => s.adminEmail);
  const setAdminAuth = useAppStore((s) => s.setAdminAuth);
  const demoMode = useAppStore((s) => s.demoMode);
  const setDemoMode = useAppStore((s) => s.setDemoMode);
  const pushToast = useAppStore((s) => s.pushToast);
  const qc = useQueryClient();

  const [sandbox, setSandbox] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [includeDemo, setIncludeDemo] = useState(false);
  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('all');
  const [page, setPage] = useState(0);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Executive Memo AI state
  const [memoLoading, setMemoLoading] = useState(false);
  const [memo, setMemo] = useState<{
    title: string;
    executiveSummary: string;
    keyFindings: string[];
    recommendedActions: string[];
  } | null>(null);

  // Question Bank & AI Extractor state
  const [extractLoading, setExtractLoading] = useState(false);
  const [draftQ, setDraftQ] = useState<{
    track: 'mufakkir' | 'qudurat' | 'tahsili';
    category: 'quant' | 'verbal' | 'math' | 'physics' | 'chemistry' | 'biology';
    skill: string;
    difficulty: 'سهل' | 'متوسط' | 'متقدم';
    prompt: string;
    options: [string, string, string, string];
    correct: number;
    trap: string;
    explanation: string;
  } | null>(null);

  // Settings form
  const [prodQrUrl, setProdQrUrl] = useState('');
  const [verifiedMailerUrl, setVerifiedMailerUrl] = useState('');
  const [health, setHealth] = useState<{ ok: boolean; latencyMs: number } | null>(null);

  const canQueryCloud = isAdminAuthed && !sandbox;

  const { data: kpisData } = useQuery({
    queryKey: ['admin-kpis', includeDemo, canQueryCloud],
    queryFn: () => (canQueryCloud ? fetchAdminKpis(includeDemo) : Promise.resolve(null)),
    enabled: canQueryCloud,
  });

  const { data: topTraps = [] } = useQuery({
    queryKey: ['top-traps'],
    queryFn: fetchTopTraps,
    enabled: isAdminAuthed || sandbox,
  });

  const { data: visitsPage } = useQuery({
    queryKey: ['admin-visits', page, search, gradeFilter, includeDemo],
    queryFn: () => fetchVisitsPage({ page, pageSize: 15, search, grade: gradeFilter, includeDemo }),
    enabled: canQueryCloud && tab === 'records',
  });

  const { data: customQuestions = [] } = useQuery({
    queryKey: ['custom-questions'],
    queryFn: fetchCustomQuestions,
    enabled: isAdminAuthed || sandbox,
  });

  const { data: emailLogs = [] } = useQuery({
    queryKey: ['admin-email-logs'],
    queryFn: fetchEmailLogs,
    enabled: canQueryCloud && tab === 'mail',
  });

  useQuery({
    queryKey: ['admin-settings'],
    queryFn: async () => {
      const s = await fetchAdminSettings();
      if (s) {
        setProdQrUrl(s.prod_qr_url || '');
        setVerifiedMailerUrl(s.verified_mailer_url || '');
        setDemoMode(Boolean(s.demo_mode));
      }
      return s;
    },
    enabled: canQueryCloud && tab === 'settings',
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: loginEmail.trim(),
      password: loginPass,
    });
    setAuthLoading(false);
    if (error || !data.session) {
      setAuthError('بيانات الدخول غير صحيحة. تأكد من البريد وكلمة مرور حساب المشرف في Supabase Auth.');
      return;
    }
    setSandbox(false);
    setAdminAuth(true, data.user?.email || loginEmail);
    pushToast('تم تسجيل دخول المشرف بنجاح.', 'success');
  };

  const handleLogout = async () => {
    if (isAdminAuthed) await supabase.auth.signOut();
    setAdminAuth(false, null);
    setSandbox(false);
  };

  // Sign-In Screen
  if (!isAdminAuthed && !sandbox) {
    return (
      <div className="max-w-md mx-auto py-8">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-7 space-y-5">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-xl bg-[#eef7f8] dark:bg-[#153439] text-[#166970] dark:text-[#7fd4db] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              بوابة المشرف التحليلية (BI)
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              محمية بمصادقة Supabase Auth الحقيقية — لا توجد كلمات مرور ثابتة داخل التطبيق.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-3">
            <input
              type="email"
              required
              dir="ltr"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="admin@school.edu.sa"
              className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] text-sm"
            />
            <input
              type="password"
              required
              dir="ltr"
              value={loginPass}
              onChange={(e) => setLoginPass(e.target.value)}
              placeholder="كلمة المرور"
              className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] text-sm"
            />
            {authError && (
              <div className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/30 p-3 rounded-lg">
                {authError}
              </div>
            )}
            <button
              type="submit"
              disabled={authLoading}
              className="w-full min-h-[50px] rounded-xl bg-[#0f5257] hover:bg-[#0a383c] text-white font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              تسجيل الدخول
            </button>
          </form>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-center">
            <button
              type="button"
              onClick={() => setSandbox(true)}
              className="text-xs font-bold text-[#166970] dark:text-[#7fd4db] hover:underline"
            >
              معاينة تجريبية آمنة (Sandbox Preview — بدون بيانات طلاب)
            </button>
          </div>
        </div>
      </div>
    );
  }

  const kpis = sandbox ? SANDBOX_KPIS : kpisData || {
    total_visits: 0,
    diag_count: 0,
    avg_score: 0,
    early_alerts: 0,
    histogram: [0, 0, 0, 0],
    grades: {},
    class_sections: {},
    peak_hours: {},
    pre_post_delta: 0,
  };

  const handleGenerateMemo = async () => {
    setMemoLoading(true);
    const res = await requestExecutiveMemo({
      kpis: kpis as unknown as Record<string, unknown>,
      topTraps,
      classSections: kpis.class_sections || {},
    });
    setMemoLoading(false);
    if (res.ok && res.memo) setMemo(res.memo);
    else pushToast(res.error || 'تعذّر توليد الملخص التنفيذي.', 'warning');
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const isExcel = /\.(xlsx|xls)$/i.test(file.name);
      const parsed = isExcel
        ? await parseQuestionsExcel(file)
        : parseQuestionsCsv(await file.text());

      if (parsed.rows.length === 0) {
        pushToast(`لم تُستورد أسئلة صالحة. ${parsed.errors[0] || ''}`, 'warning');
        return;
      }

      if (sandbox) {
        pushToast(`تم تحليل ${parsed.rows.length} سؤالاً بنجاح (وضع المعاينة التجريبية).`, 'success');
        return;
      }

      const res = await insertCustomQuestionsBulk(parsed.rows);
      qc.invalidateQueries({ queryKey: ['custom-questions'] });
      if (res.count === 0) {
        pushToast(
          `فشل استيراد الأسئلة (0 من ${parsed.rows.length}): ${res.error || 'تحقق من سياسات الأمان (RLS) لجدول custom_questions.'}`,
          'error'
        );
      } else if (res.count < parsed.rows.length) {
        pushToast(
          `تم استيراد ${res.count} من ${parsed.rows.length} سؤالاً. سبب فشل البقية: ${res.error || 'خطأ في الحفظ.'}`,
          'warning'
        );
      } else {
        pushToast(`تم استيراد ${res.count} من ${parsed.rows.length} سؤالاً إلى السحابة بنجاح.`, 'success');
      }
    } catch {
      pushToast('حدث خطأ أثناء قراءة الملف.', 'error');
    }
    e.target.value = '';
  };

  const handleExtractImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExtractLoading(true);
    setDraftQ(null);

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = String(reader.result || '');
      const res = await requestExtractQuestion({
        imageBase64: base64,
        mimeType: file.type || 'image/jpeg',
      });
      setExtractLoading(false);
      if (res.ok && res.question) {
        setDraftQ(res.question);
        pushToast('تم استخراج السؤال من الصورة — راجعه ثم اعتمده للنشر.', 'success');
      } else {
        pushToast(res.error || 'تعذّر تحليل الصورة.', 'warning');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const publishDraft = async () => {
    if (!draftQ) return;
    if (sandbox) {
      pushToast('لا يمكن النشر للسحابة أثناء وضع المعاينة التجريبية.', 'warning');
      return;
    }
    const res = await insertCustomQuestionsBulk([draftQ]);
    if (res.ok) {
      setDraftQ(null);
      qc.invalidateQueries({ queryKey: ['custom-questions'] });
      pushToast('تم نشر السؤال المستخرج في بنك المدرسة السحابي!', 'success');
    } else {
      pushToast(`تعذّر حفظ السؤال: ${res.error || 'تحقق من صلاحيات المشرف.'}`, 'error');
    }
  };

  const exportRecords = () => {
    const rows = visitsPage?.rows || [];
    exportCsvWithBom(
      `observatory_visits_${new Date().toISOString().slice(0, 10)}.csv`,
      ['الاسم', 'الصف', 'الشعبة', 'الخدمة', 'الدرجة', 'التقدير', 'الفخاخ', 'تجريبي', 'التاريخ'],
      rows.map((r) => [
        r.student_name,
        r.grade,
        r.class_section || '',
        r.service,
        r.score_num,
        r.score_label,
        r.traps,
        r.is_demo ? 'نعم' : 'لا',
        new Date(r.created_at).toLocaleString('ar-SA'),
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            لوحة المشرف التحليلية (BI)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            {sandbox
              ? 'وضع المعاينة التجريبية الآمنة (Sandbox) — أرقام عرض بدون بيانات طلاب حقيقية'
              : `مسجل الدخول: ${adminEmail}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            طباعة تقرير A4
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            خروج
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-slate-200/70 dark:bg-[#101d21] no-print">
        {[
          { id: 'overview' as const, label: 'المؤشرات والتقرير' },
          { id: 'records' as const, label: 'سجل الطلاب' },
          { id: 'bank' as const, label: 'بنك الأسئلة و AI Vision' },
          { id: 'mail' as const, label: 'سجل البريد' },
          { id: 'settings' as const, label: 'إعدادات السحابة' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-[42px] px-4 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition-colors ${
              tab === t.id
                ? 'bg-white dark:bg-[#166970] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview / A4 Report */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="print-only border-b-2 border-[#166970] pb-4 mb-4">
            <h1 className="text-2xl font-extrabold text-[#0f5257]">
              التقرير الرسمي لشواهد تقويم الأداء المدرسي — مرصد القدرات والتحصيلي
            </h1>
            <div className="text-sm text-slate-600 mt-1">
              ثانوية الأمير عبدالمجيد الأولى بجدة · تاريخ الإصدار: {new Date().toLocaleDateString('ar-SA')}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'إجمالي الزيارات', val: kpis.total_visits },
              { label: 'اختبارات تشخيصية', val: kpis.diag_count },
              { label: 'متوسط الدرجات', val: `${kpis.avg_score}%` },
              { label: 'أثر القبلي / البعدي', val: `${kpis.pre_post_delta >= 0 ? '+' : ''}${kpis.pre_post_delta}%` },
              { label: 'تنبيهات التدخل المبكر (<50%)', val: kpis.early_alerts },
            ].map((c) => (
              <div key={c.label} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-4 print-card">
                <div className="text-2xl font-extrabold text-[#166970] dark:text-[#7fd4db] tabular-nums">{c.val}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{c.label}</div>
              </div>
            ))}
          </div>

          {/* AI Executive Memo */}
          <div className="rounded-2xl border border-[#e6cf85] dark:border-[#6e5a1d] bg-[#fcf8eb] dark:bg-[#1f1a0c] p-6 space-y-3 print-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-slate-900 dark:text-white">
                الملخص التنفيذي الرسمي لشواهد التميز المدرسي
              </h2>
              <button
                type="button"
                onClick={handleGenerateMemo}
                disabled={memoLoading}
                className="min-h-[42px] px-4 rounded-xl bg-[#0f5257] text-white text-xs font-bold inline-flex items-center gap-1.5 no-print"
              >
                {memoLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                توليد ملخص تنفيذي بالذكاء الاصطناعي
              </button>
            </div>
            {memo ? (
              <div className="space-y-3 text-sm text-slate-800 dark:text-slate-200">
                <div className="font-bold text-[#0f5257] dark:text-[#e7c85c]">{memo.title}</div>
                <p className="leading-relaxed">{memo.executiveSummary}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div>
                    <div className="font-bold mb-1">أبرز القراءات:</div>
                    <ul className="list-disc pr-5 space-y-1">
                      {memo.keyFindings.map((f, i) => <li key={i}>{f}</li>)}
                    </ul>
                  </div>
                  <div>
                    <div className="font-bold mb-1">التوصيات العلاجية:</div>
                    <ul className="list-disc pr-5 space-y-1">
                      {memo.recommendedActions.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                اضغط الزر أعلاه لتحويل المؤشرات الحية وأداء الفصول وأوقات الذروة إلى ملخص رسمي جاهز للطباعة في تقرير A4.
              </p>
            )}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5 print-card">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-4">توزيع درجات الطلاب (Histogram)</h3>
              <Bar
                data={{
                  labels: ['0-39%', '40-59%', '60-79%', '80-100%'],
                  datasets: [{ label: 'عدد الطلاب', data: kpis.histogram, backgroundColor: ['#dc2626', '#d4af37', '#3a8e96', '#166970'], borderRadius: 6 }],
                }}
                options={{ plugins: { legend: { display: false } } }}
              />
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5 print-card">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-4">مقارنة متوسط الأداء حسب الفصول والشعب</h3>
              <Bar
                data={{
                  labels: Object.keys(kpis.class_sections || kpis.grades),
                  datasets: [{
                    label: 'المتوسط (%)',
                    data: kpis.class_sections
                      ? Object.values(kpis.class_sections).map((s) => s.avg)
                      : Object.values(kpis.grades),
                    backgroundColor: '#166970',
                    borderRadius: 6,
                  }],
                }}
                options={{ scales: { y: { min: 0, max: 100 } }, plugins: { legend: { display: false } } }}
              />
            </div>

            <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5 print-card">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-4">أوقات الذروة في المرصد</h3>
              <Line
                data={{
                  labels: Object.keys(kpis.peak_hours).sort((a, b) => Number(a) - Number(b)).map((h) => `${h}:00`),
                  datasets: [{
                    label: 'الزيارات',
                    data: Object.keys(kpis.peak_hours).sort((a, b) => Number(a) - Number(b)).map((h) => kpis.peak_hours[h]),
                    borderColor: '#166970',
                    backgroundColor: 'rgba(22,105,112,0.12)',
                    tension: 0.35,
                  }],
                }}
                options={{ plugins: { legend: { display: false } } }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Records Tab */}
      {tab === 'records' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              placeholder="بحث بالاسم أو الخدمة أو الفخ..."
              className="flex-1 min-w-[180px] min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] text-sm"
            />
            <select
              value={gradeFilter}
              onChange={(e) => { setGradeFilter(e.target.value); setPage(0); }}
              className="min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] text-sm"
            >
              <option value="all">جميع الصفوف</option>
              {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
            <label className="text-xs flex items-center gap-1.5 px-2">
              <input type="checkbox" checked={includeDemo} onChange={(e) => setIncludeDemo(e.target.checked)} />
              تضمين التجريبي
            </label>
            <button
              type="button"
              onClick={exportRecords}
              className="min-h-[44px] px-4 rounded-xl bg-[#166970] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              تصدير CSV
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="border-b border-slate-200 dark:border-slate-700 text-xs text-slate-500">
                <tr>
                  <th className="py-2.5 px-2">الطالب</th>
                  <th className="py-2.5 px-2">الصف / الشعبة</th>
                  <th className="py-2.5 px-2">الخدمة</th>
                  <th className="py-2.5 px-2">النتيجة</th>
                  <th className="py-2.5 px-2">الفخاخ</th>
                  <th className="py-2.5 px-2">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(visitsPage?.rows || []).map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 px-2 font-bold">{r.student_name}</td>
                    <td className="py-2.5 px-2 text-xs">{r.grade} {r.class_section ? `(${r.class_section})` : ''}</td>
                    <td className="py-2.5 px-2 text-xs">{r.service}</td>
                    <td className="py-2.5 px-2 tabular-nums font-bold">{r.score_num !== null ? `${r.score_num}%` : r.score_label}</td>
                    <td className="py-2.5 px-2 text-xs text-slate-500 max-w-[200px] truncate">{r.traps || '—'}</td>
                    <td className="py-2.5 px-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(r.id)}
                        aria-label="حذف السجل"
                        className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {(visitsPage?.rows || []).length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                      {sandbox ? 'السجلات الفردية مخفية في وضع المعاينة التجريبية.' : 'لا توجد سجلات مطابقة.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {canQueryCloud && (
            <div className="flex items-center justify-between text-xs pt-2">
              <span className="tabular-nums text-slate-500">إجمالي السجلات: {visitsPage?.count ?? 0}</span>
              <div className="flex gap-2">
                <button disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="px-3 py-1.5 rounded-lg border disabled:opacity-40">السابق</button>
                <button disabled={(page + 1) * 15 >= (visitsPage?.count ?? 0)} onClick={() => setPage((p) => p + 1)} className="px-3 py-1.5 rounded-lg border disabled:opacity-40">التالي</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bank & AI Vision Extractor */}
      {tab === 'bank' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101d21] p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:border-[#166970] gap-2">
              <Upload className="w-8 h-8 text-[#166970] dark:text-[#7fd4db]" />
              <div className="font-bold text-sm text-slate-900 dark:text-white">
                استيراد جماعي (CSV / Excel .xlsx)
              </div>
              <div className="text-xs text-slate-500">مدعوم بمكتبتي PapaParse (RFC-4180) و SheetJS</div>
              <input type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={handleFileImport} />
            </label>

            <label className="rounded-2xl border-2 border-dashed border-[#d4af37] bg-[#fcf8eb] dark:bg-[#1f1a0c] p-6 flex flex-col items-center justify-center text-center cursor-pointer gap-2">
              {extractLoading ? <Loader2 className="w-8 h-8 animate-spin text-[#b58f1a]" /> : <ImageIcon className="w-8 h-8 text-[#b58f1a]" />}
              <div className="font-bold text-sm text-slate-900 dark:text-white">
                مستخرج التجميعات بالرؤية (Gemini Vision)
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                ارفع صورة سؤال من ورقي المفكر لتحويله تلقائياً إلى JSON + LaTeX
              </div>
              <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleExtractImage} />
            </label>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                قالب Excel الافتراضي للأسئلة (6 أمثلة + ورقة دليل القيم المعتمدة)
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                حمّل القالب بعناوين الحقول المعتمدة، عدّل الأمثلة وأضف أسئلتك ثم ارفعه عبر الاستيراد الجماعي أعلاه.
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => downloadQuestionsTemplateExcel('xls')}
                className="min-h-[40px] px-4 rounded-xl border border-[#166970] text-[#0f5257] dark:text-[#7fd4db] hover:bg-[#eef7f8] dark:hover:bg-[#153439] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>تحميل قالب .xls</span>
              </button>
              <button
                type="button"
                onClick={() => downloadQuestionsTemplateExcel('xlsx')}
                className="min-h-[40px] px-4 rounded-xl bg-[#0f5257] hover:bg-[#0a383c] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>تحميل قالب .xlsx</span>
              </button>
            </div>
          </div>

          {draftQ && (
            <div className="rounded-2xl border border-[#166970] bg-white dark:bg-[#101d21] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-[#166970] dark:text-[#7fd4db]">مراجعة السؤال المستخرج قبل النشر</h3>
                <button type="button" onClick={publishDraft} className="min-h-[42px] px-5 rounded-xl bg-[#0f5257] text-white text-xs font-bold inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  اعتماد ونشر سحابياً
                </button>
              </div>
              <div className="text-base font-bold"><MathText text={draftQ.prompt} /></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                {draftQ.options.map((op, i) => (
                  <div key={i} className={`p-3 rounded-lg border ${i === draftQ.correct ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/30' : 'border-slate-200 dark:border-slate-700'}`}>
                    <MathText text={op} />
                  </div>
                ))}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                المسار: {draftQ.track} · المهارة: {draftQ.skill} · الفخ: {draftQ.trap}
              </div>
              <div className="text-xs text-slate-700 dark:text-slate-200"><MathText text={draftQ.explanation} /></div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5 space-y-3">
            <h3 className="font-bold text-slate-900 dark:text-white">أسئلة المدرسة السحابية ({customQuestions.length})</h3>
            {customQuestions.map((q: QuestionItem) => (
              <div key={q.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="min-w-0 text-sm">
                  <div className="font-bold truncate"><MathText text={q.prompt} /></div>
                  <div className="text-xs text-slate-500">{q.skill} · {q.difficulty}</div>
                </div>
                {!sandbox && (
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteCustomQuestion(q.id);
                      qc.invalidateQueries({ queryKey: ['custom-questions'] });
                    }}
                    className="p-2 text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Email Logs */}
      {tab === 'mail' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5 space-y-3 overflow-x-auto">
          <h3 className="font-bold text-slate-900 dark:text-white">سجل تسليم البريد وحالاته الصادقة</h3>
          <table className="w-full text-sm text-right">
            <thead className="border-b border-slate-200 dark:border-slate-700 text-xs text-slate-500">
              <tr>
                <th className="py-2 px-2">الطالب</th>
                <th className="py-2 px-2">البريد</th>
                <th className="py-2 px-2">الحالة</th>
                <th className="py-2 px-2">التفاصيل</th>
                <th className="py-2 px-2">إعادة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {emailLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2 px-2 font-bold">{log.student_name}</td>
                  <td className="py-2 px-2 text-xs" dir="ltr">{log.to_email}</td>
                  <td className="py-2 px-2 text-xs font-bold">{log.status}</td>
                  <td className="py-2 px-2 text-xs text-slate-500 max-w-xs truncate">{log.detail}</td>
                  <td className="py-2 px-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await dispatchBagEmail({
                          studentName: log.student_name,
                          grade: log.grade,
                          toEmail: log.to_email,
                          folders: log.folders.split('، '),
                        });
                        qc.invalidateQueries({ queryKey: ['admin-email-logs'] });
                        pushToast('تمت إعادة محاولة الإرسال.', 'info');
                      }}
                      className="p-2 text-[#166970]"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Settings */}
      {tab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-6 space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white">إعدادات السحابة وبوابة البريد</h3>
            <label className="flex items-center gap-2 text-sm font-bold">
              <input type="checkbox" checked={demoMode} onChange={(e) => setDemoMode(e.target.checked)} className="w-4 h-4 accent-[#166970]" />
              تفعيل وضع العرض التجريبي (demo_mode)
            </label>
            <label className="block text-xs text-slate-600 dark:text-slate-300">
              رابط النشر الرسمي لتوليد باركود الطاولة (prod_qr_url)
              <input
                type="url"
                dir="ltr"
                value={prodQrUrl}
                onChange={(e) => setProdQrUrl(e.target.value)}
                placeholder="https://observatory.school.edu.sa"
                className="w-full mt-1 min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] text-sm"
              />
            </label>
            <label className="block text-xs text-slate-600 dark:text-slate-300">
              رابط Edge Function للبريد الموثّق (Resend / Brevo)
              <input
                type="url"
                dir="ltr"
                value={verifiedMailerUrl}
                onChange={(e) => setVerifiedMailerUrl(e.target.value)}
                placeholder="https://sescmeynkvbywohmmnpt.supabase.co/functions/v1/send-bag-email"
                className="w-full mt-1 min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] text-sm"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  if (sandbox) return;
                  const ok = await updateAdminSettings({ demo_mode: demoMode, prod_qr_url: prodQrUrl, verified_mailer_url: verifiedMailerUrl });
                  pushToast(ok ? 'تم حفظ الإعدادات سحابياً.' : 'تعذّر حفظ الإعدادات.', ok ? 'success' : 'error');
                }}
                className="min-h-[46px] px-5 rounded-xl bg-[#0f5257] text-white text-xs font-bold"
              >
                حفظ الإعدادات
              </button>
              <button
                type="button"
                onClick={async () => setHealth(await checkCloudHealth())}
                className="min-h-[46px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Activity className="w-4 h-4" />
                فحص صحة السحابة
              </button>
            </div>
            {health && (
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                الحالة: {health.ok ? 'متصل بنجاح' : 'تعذّر الاتصال'} · زمن الاستجابة: {health.latencyMs}ms
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-6 flex flex-col items-center text-center gap-4">
            <h3 className="font-bold text-slate-900 dark:text-white">باركود طاولة المرصد</h3>
            <div className="p-3 bg-white rounded-xl border border-slate-200">
              <QRCodeSVG value={prodQrUrl || window.location.origin} size={156} />
            </div>
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <FileCode2 className="w-4 h-4" />
              <span>ملفات الترقية مرفقة بالمشروع: v11_upgrade.sql · send-bag-email · ai-tutor</span>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmDeleteId)}
        title="تأكيد حذف السجل"
        message="هل أنت متأكد من حذف هذا السجل نهائياً من قاعدة البيانات السحابية؟"
        confirmLabel="حذف نهائي"
        danger
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={async () => {
          if (confirmDeleteId) {
            await deleteVisitRecord(confirmDeleteId);
            qc.invalidateQueries({ queryKey: ['admin-visits'] });
            qc.invalidateQueries({ queryKey: ['admin-kpis'] });
            pushToast('تم حذف السجل.', 'info');
          }
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
}
