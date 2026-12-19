import type { AiTrapTutorResponse } from '../types';

export async function requestTrapTutor(payload: {
  prompt: string;
  options: string[];
  correctIndex: number;
  studentChoice?: number;
  trap: string;
  skill: string;
  explanation: string;
}): Promise<{ ok: boolean; data?: AiTrapTutorResponse; error?: string }> {
  try {
    const res = await fetch('/api/ai/trap-tutor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    return { ok: false, error: 'تعذّر الوصول إلى الخادم. تحقق من الاتصال بالإنترنت.' };
  }
}

export async function requestSocraticHint(payload: {
  prompt: string;
  options: string[];
  skill: string;
  trap: string;
}): Promise<{ ok: boolean; hint?: string; error?: string }> {
  try {
    const res = await fetch('/api/ai/socratic-hint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    return { ok: false, error: 'تعذّر الوصول إلى خدمة التلميح الذكي.' };
  }
}

export async function requestExtractQuestion(payload: {
  imageBase64: string;
  mimeType: string;
}): Promise<{
  ok: boolean;
  question?: {
    track: 'mufakkir' | 'qudurat' | 'tahsili';
    category: 'quant' | 'verbal' | 'math' | 'physics' | 'chemistry' | 'biology';
    skill: string;
    difficulty: 'سهل' | 'متوسط' | 'متقدم';
    prompt: string;
    options: [string, string, string, string];
    correct: number;
    trap: string;
    explanation: string;
  };
  error?: string;
}> {
  try {
    const res = await fetch('/api/ai/extract-question', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    return { ok: false, error: 'تعذّر تحليل الصورة حالياً.' };
  }
}

export async function requestExecutiveMemo(payload: {
  kpis?: Record<string, unknown>;
  topTraps?: { trap_name: string; hit_count: number }[];
  classSections?: Record<string, unknown>;
  studentSummary?: Record<string, unknown>;
}): Promise<{
  ok: boolean;
  memo?: {
    title: string;
    executiveSummary: string;
    keyFindings: string[];
    recommendedActions: string[];
  };
  note?: string;
  error?: string;
}> {
  try {
    const res = await fetch('/api/ai/executive-memo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    return { ok: false, error: 'تعذّر توليد الملخص التنفيذي.' };
  }
}

export async function requestTargetCoach(payload: {
  currentWeighted: number;
  targetWeighted: number;
  schoolScore: number;
  quduratScore: number;
  tahsiliScore: number;
  templateName: string;
  weakSkills: string[];
}): Promise<{
  ok: boolean;
  coach?: {
    gapAnalysis: string;
    priorityExam: string;
    weeklyPlan: string[];
    dailyMinutes: number;
  };
  error?: string;
}> {
  try {
    const res = await fetch('/api/ai/target-coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    return { ok: false, error: 'تعذّر توليد خطة القبول الجامعي.' };
  }
}
