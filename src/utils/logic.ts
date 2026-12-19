import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type { QuestionCategory, QuestionItem, ShuffledQuestion, DifficultyLevel } from '../types';

/**
 * Fisher-Yates shuffle that respects lockOrder: true (for quantitative comparisons).
 */
export function shuffleQuestionOptions(
  question: QuestionItem,
  rng: () => number = Math.random
): ShuffledQuestion {
  const indices = question.options.map((_, i) => i);
  if (!question.lockOrder) {
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
  }
  const displayOptions = indices.map((origIdx) => question.options[origIdx]);
  const displayCorrect = indices.indexOf(question.correct);
  return {
    ...question,
    displayOptions,
    displayCorrect: displayCorrect >= 0 ? displayCorrect : 0,
    originalIndices: indices,
  };
}

export function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Pure weighted ratio calculation validating sum of weights === 100%.
 */
export interface WeightedRatioInput {
  schoolScore: number;
  quduratScore: number;
  tahsiliScore: number;
  schoolWeight: number;
  quduratWeight: number;
  tahsiliWeight: number;
}

export interface WeightedRatioResult {
  valid: boolean;
  weightsSum: number;
  ratio: number | null;
  formatted: string;
  warning: string | null;
}

export function calculateWeightedRatio(input: WeightedRatioInput): WeightedRatioResult {
  const weightsSum =
    Math.round((Number(input.schoolWeight) + Number(input.quduratWeight) + Number(input.tahsiliWeight)) * 100) / 100;
  if (Math.abs(weightsSum - 100) > 0.01) {
    return {
      valid: false,
      weightsSum,
      ratio: null,
      formatted: '—',
      warning: `مجموع الأوزان يساوي ${weightsSum}% ويجب أن يساوي 100% بالضبط.`,
    };
  }
  const ratio =
    (Number(input.schoolScore) * Number(input.schoolWeight) +
      Number(input.quduratScore) * Number(input.quduratWeight) +
      Number(input.tahsiliScore) * Number(input.tahsiliWeight)) /
    100;
  const clamped = Math.max(0, Math.min(100, ratio));
  return {
    valid: true,
    weightsSum: 100,
    ratio: Math.round(clamped * 100) / 100,
    formatted: `${clamped.toFixed(2)}%`,
    warning: null,
  };
}

/**
 * Evaluate diagnostic answers & compute skill breakdown + 7-day dynamic plan.
 */
export function evaluateDiagnostic(
  questions: ShuffledQuestion[],
  answers: Record<string, number>
) {
  let correctCount = 0;
  const skillTotals: Record<string, { correct: number; total: number }> = {};
  const trapsHit: string[] = [];

  for (const q of questions) {
    const chosen = answers[q.id];
    const isRight = chosen === q.displayCorrect;
    if (isRight) correctCount++;
    else if (q.trap) trapsHit.push(q.trap);

    if (!skillTotals[q.skill]) {
      skillTotals[q.skill] = { correct: 0, total: 0 };
    }
    skillTotals[q.skill].total++;
    if (isRight) skillTotals[q.skill].correct++;
  }

  const skillBreakdown: Record<string, { correct: number; total: number; percent: number }> = {};
  for (const [skill, stat] of Object.entries(skillTotals)) {
    skillBreakdown[skill] = {
      correct: stat.correct,
      total: stat.total,
      percent: stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0,
    };
  }

  const sortedSkills = Object.entries(skillBreakdown).sort((a, b) => a[1].percent - b[1].percent);
  const weakestSkills = sortedSkills.slice(0, 2).map(([name]) => name);
  const total = questions.length;
  const scorePercent = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  const w1 = weakestSkills[0] || 'التأسيس الكمي';
  const w2 = weakestSkills[1] || 'المهارات اللفظية';
  const sevenDayPlan = [
    { day: 'اليوم 1', focus: w1, task: `مراجعة قوانين "${w1}" وحل 10 تدريبات بلا مؤقت.` },
    { day: 'اليوم 2', focus: w1, task: `كسر فخاخ "${w1}" عبر رادار فخاخ التسرع وتسجيل الملاحظات.` },
    { day: 'اليوم 3', focus: w2, task: `تأسيس مركز لمهارة "${w2}" مع تدوين الكلمات أو الصيغ المفتاحية.` },
    { day: 'اليوم 4', focus: w2, task: `تطبيق 12 سؤالاً من تجميعات ورقي المفكر (1446-1447هـ).` },
    { day: 'اليوم 5', focus: 'السرعة وإدارة الوقت', task: 'جولتان في تحدي الـ 60 ثانية + جولة محاكي الدقائق الخمس.' },
    { day: 'اليوم 6', focus: 'مراجعة التكرار المتباعد', task: 'إعادة حل بطاقات صندوق لايتنر التي أخطأت فيها.' },
    { day: 'اليوم 7', focus: 'قياس البعدي', task: 'إعادة الاختبار التشخيصي لقياس التحسن وتحديث خطة القبول.' },
  ];

  const categoriesMissed = new Set(
    questions.filter((q) => answers[q.id] !== q.displayCorrect).map((q) => q.category)
  );
  const recommendedBags: string[] = ['bag_collections'];
  if (categoriesMissed.has('quant')) recommendedBags.push('bag_quant');
  if (categoriesMissed.has('verbal')) recommendedBags.push('bag_verbal');
  if (
    categoriesMissed.has('math') ||
    categoriesMissed.has('physics') ||
    categoriesMissed.has('chemistry') ||
    categoriesMissed.has('biology')
  ) {
    recommendedBags.push('bag_tahsili');
  }

  return {
    total,
    correctCount,
    scorePercent,
    skillBreakdown,
    weakestSkills,
    trapsHit: Array.from(new Set(trapsHit)),
    sevenDayPlan,
    recommendedBags,
  };
}

/**
 * RFC-4180 compliant CSV parser using PapaParse (supports Arabic commas & LaTeX).
 */
export interface ParsedQuestionRow {
  track: 'mufakkir' | 'qudurat' | 'tahsili';
  category: QuestionCategory;
  skill: string;
  difficulty: DifficultyLevel;
  prompt: string;
  options: [string, string, string, string];
  correct: 0 | 1 | 2 | 3;
  trap: string;
  explanation: string;
}

function normalizeRow(row: Record<string, unknown>): ParsedQuestionRow | null {
  const g = (k: string) => String(row[k] ?? '').trim();
  const prompt = g('prompt') || g('السؤال');
  const opt0 = g('option_a') || g('opt0') || g('أ');
  const opt1 = g('option_b') || g('opt1') || g('ب');
  const opt2 = g('option_c') || g('opt2') || g('ج');
  const opt3 = g('option_d') || g('opt3') || g('د');
  if (!prompt || !opt0 || !opt1 || !opt2 || !opt3) return null;

  const rawTrack = g('track') || g('المسار');
  const track: 'mufakkir' | 'qudurat' | 'tahsili' =
    rawTrack === 'qudurat' || rawTrack === 'قدرات'
      ? 'qudurat'
      : rawTrack === 'tahsili' || rawTrack === 'تحصيلي'
        ? 'tahsili'
        : 'mufakkir';

  const rawCat = g('category') || g('التصنيف');
  const allowedCats: QuestionCategory[] = ['quant', 'verbal', 'math', 'physics', 'chemistry', 'biology'];
  const category: QuestionCategory = allowedCats.includes(rawCat as QuestionCategory)
    ? (rawCat as QuestionCategory)
    : 'quant';

  const rawDiff = g('difficulty') || g('الصعوبة');
  const difficulty: DifficultyLevel =
    rawDiff === 'سهل' || rawDiff === 'متقدم' ? rawDiff : 'متوسط';

  const rawCorrect = Number(g('correct') || g('الاجابة') || 0);
  const correct = ([0, 1, 2, 3].includes(rawCorrect) ? rawCorrect : 0) as 0 | 1 | 2 | 3;

  return {
    track,
    category,
    skill: g('skill') || g('المهارة') || 'عامة',
    difficulty,
    prompt,
    options: [opt0, opt1, opt2, opt3],
    correct,
    trap: g('trap') || g('الفخ') || 'التسرع في القراءة',
    explanation: g('explanation') || g('الشرح') || '',
  };
}

export function parseQuestionsCsv(csvText: string): { rows: ParsedQuestionRow[]; errors: string[] } {
  const result = Papa.parse<Record<string, unknown>>(csvText.replace(/^\uFEFF/, ''), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim().toLowerCase(),
  });

  const rows: ParsedQuestionRow[] = [];
  const errors: string[] = [];

  for (const e of result.errors) {
    errors.push(`سطر ${e.row ?? '?'}: ${e.message}`);
  }

  result.data.forEach((rawRow, idx) => {
    const normalized = normalizeRow(rawRow);
    if (normalized) rows.push(normalized);
    else errors.push(`سطر ${idx + 2}: حقول ناقصة (المطلوب: prompt والخيارات الأربعة).`);
  });

  return { rows, errors };
}

export async function parseQuestionsExcel(file: File): Promise<{ rows: ParsedQuestionRow[]; errors: string[] }> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return { rows: [], errors: ['ملف Excel فارغ.'] };
  const sheet = workbook.Sheets[sheetName];
  const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
  const rows: ParsedQuestionRow[] = [];
  const errors: string[] = [];
  jsonRows.forEach((raw, idx) => {
    const lowered: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(raw)) {
      lowered[k.trim().toLowerCase()] = v;
    }
    const normalized = normalizeRow(lowered);
    if (normalized) rows.push(normalized);
    else errors.push(`صف ${idx + 2}: بيانات غير مكتملة.`);
  });
  return { rows, errors };
}

export function exportCsvWithBom(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const escapeCell = (val: string | number | null | undefined) => {
    const s = String(val ?? '');
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const lines = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))];
  const csv = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * SHA-256 hash helper for optional 4-digit emergency checklist PIN.
 */
export async function hashPin(pin: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`observatory-v11-pin:${pin.trim()}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateStudentCode(name: string, grade: string, classSection: string): string {
  const cleanName = name.trim().replace(/\s+/g, '_').slice(0, 24);
  const cleanGrade = grade.trim().replace(/\s+/g, '_').slice(0, 12);
  const cleanSec = classSection.trim().replace(/[^a-zA-Z0-9\u0600-\u06FF/-]/g, '') || 'عام';
  if (!cleanName) return '';
  return `${cleanName}__${cleanGrade}__${cleanSec}`;
}

export function generateRandomNickname(): string {
  const adjectives = ['فارس', 'صقر', 'نجم', 'قائد', 'مبدع', 'بطل', 'متألق', 'ذكي', 'طموح', 'ملهم'];
  const nouns = ['المفكر', 'القياس', 'الهندسة', 'المئة', 'الأرقام', 'المنطق', 'التحصيلي', 'الكمي', 'اللفظي', 'القمة'];
  const a = adjectives[Math.floor(Math.random() * adjectives.length)];
  const n = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.floor(10 + Math.random() * 89);
  return `${a} ${n} ${num}`;
}

export function formatTimeMMSS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}
