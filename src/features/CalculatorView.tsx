import { useEffect, useState } from 'react';
import { Calculator, AlertTriangle, Sparkles, Loader2, Lock, CheckSquare, BookOpen } from 'lucide-react';
import { EMERGENCY_CHECKLIST_ITEMS, GOLDEN_RULES } from '../data/duelCards';
import { UNIVERSITY_TEMPLATES } from '../utils/config';
import { calculateWeightedRatio, hashPin } from '../utils/logic';
import { requestTargetCoach } from '../services/ai';
import { getStudentChecklistCloud, upsertStudentChecklistCloud } from '../services/supabase';
import { useAppStore } from '../store/useAppStore';
import { MathText } from '../components/MathText';
import { StudentBar } from '../components/StudentBar';

export function CalculatorView() {
  const student = useAppStore((s) => s.student);
  const lastDiagnostic = useAppStore((s) => s.lastDiagnostic);
  const pushToast = useAppStore((s) => s.pushToast);

  const [templateId, setTemplateId] = useState<string>(UNIVERSITY_TEMPLATES[0].id);
  const [schoolScore, setSchoolScore] = useState(96);
  const [quduratScore, setQuduratScore] = useState(84);
  const [tahsiliScore, setTahsiliScore] = useState(82);
  const [schoolW, setSchoolW] = useState(30);
  const [quduratW, setQuduratW] = useState(30);
  const [tahsiliW, setTahsiliW] = useState(40);
  const [targetRatio, setTargetRatio] = useState(88);

  const [coachLoading, setCoachLoading] = useState(false);
  const [coach, setCoach] = useState<{
    gapAnalysis: string;
    priorityExam: string;
    weeklyPlan: string[];
    dailyMinutes: number;
  } | null>(null);

  // 48-hour Emergency Checklist state
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [pin, setPin] = useState('');
  const [syncingList, setSyncingList] = useState(false);

  const result = calculateWeightedRatio({
    schoolScore,
    quduratScore,
    tahsiliScore,
    schoolWeight: schoolW,
    quduratWeight: quduratW,
    tahsiliWeight: tahsiliW,
  });

  const applyTemplate = (id: string) => {
    const t = UNIVERSITY_TEMPLATES.find((u) => u.id === id);
    if (!t) return;
    setTemplateId(t.id);
    setSchoolW(t.school);
    setQuduratW(t.qudurat);
    setTahsiliW(t.tahsili);
  };

  useEffect(() => {
    if (!student.code) return;
    let cancelled = false;
    setSyncingList(true);
    getStudentChecklistCloud(student.code).then((res) => {
      if (!cancelled && res.ok) setCheckedIds(res.checkedIds);
      if (!cancelled) setSyncingList(false);
    });
    return () => {
      cancelled = true;
    };
  }, [student.code]);

  const toggleChecklist = async (itemId: string) => {
    const next = checkedIds.includes(itemId)
      ? checkedIds.filter((x) => x !== itemId)
      : [...checkedIds, itemId];
    setCheckedIds(next);
    if (student.code) {
      if (pin.length === 4) {
        await hashPin(pin); // ready for v11 PIN RPC verification
      }
      const ok = await upsertStudentChecklistCloud(student.code, next);
      if (!ok) {
        pushToast('تم تحديث القائمة في الجلسة (تعذرت المزامنة السحابية المؤقتة).', 'warning');
      }
    }
  };

  const askCoach = async () => {
    if (!result.valid || result.ratio === null) {
      pushToast('صحح الأوزان أولاً لتساوي 100%.', 'warning');
      return;
    }
    setCoachLoading(true);
    const tName = UNIVERSITY_TEMPLATES.find((u) => u.id === templateId)?.name || 'مخصص';
    const res = await requestTargetCoach({
      currentWeighted: result.ratio,
      targetWeighted: targetRatio,
      schoolScore,
      quduratScore,
      tahsiliScore,
      templateName: tName,
      weakSkills: lastDiagnostic?.weakestSkills || [],
    });
    setCoachLoading(false);
    if (res.ok && res.coach) setCoach(res.coach);
    else pushToast(res.error || 'تعذّر تشغيل مستشار القبول.', 'warning');
  };

  const neededBoost =
    result.valid && result.ratio !== null ? Math.max(0, targetRatio - result.ratio) : null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          حاسبة النسبة الموزونة وطوارئ 48 ساعة
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          قوالب الجامعات السعودية، محاكي الدرجة المستهدفة، ومستشار القبول الجامعي بالذكاء الاصطناعي.
        </p>
      </div>

      <StudentBar compact />

      {/* Weighted Ratio Calculator */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <Calculator className="w-5 h-5 text-[#166970] dark:text-[#7fd4db]" />
            <span>قوالب الجامعات السعودية</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {UNIVERSITY_TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => applyTemplate(t.id)}
                className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-bold transition-colors ${
                  templateId === t.id
                    ? 'bg-[#166970] text-white border-[#166970]'
                    : 'bg-slate-50 dark:bg-[#0b1416] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                {t.name} ({t.school}/{t.qudurat}{t.tahsili > 0 ? `/${t.tahsili}` : ''})
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: 'الثانوية العامة', score: schoolScore, setScore: setSchoolScore, weight: schoolW, setWeight: setSchoolW },
            { label: 'القدرات العامة', score: quduratScore, setScore: setQuduratScore, weight: quduratW, setWeight: setQuduratW },
            { label: 'التحصيلي العلمي', score: tahsiliScore, setScore: setTahsiliScore, weight: tahsiliW, setWeight: setTahsiliW },
          ].map((f) => (
            <div key={f.label} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1416] p-4 space-y-3">
              <div className="text-sm font-bold text-slate-900 dark:text-white">{f.label}</div>
              <label className="block text-xs text-slate-500">
                الدرجة: <span className="font-bold text-slate-900 dark:text-white tabular-nums">{f.score}%</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={f.score}
                  onChange={(e) => f.setScore(Number(e.target.value))}
                  className="w-full mt-1 accent-[#166970]"
                />
              </label>
              <label className="block text-xs text-slate-500">
                الوزن (%):
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={f.weight}
                  onChange={(e) => f.setWeight(Number(e.target.value))}
                  className="w-full mt-1 min-h-[42px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101d21] text-sm font-bold tabular-nums"
                />
              </label>
            </div>
          ))}
        </div>

        {/* Result & Weight Validation */}
        <div className="rounded-xl bg-[#eef7f8] dark:bg-[#132c30] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold text-[#0f5257] dark:text-[#7fd4db]">النسبة الموزونة التقديرية</div>
            <div className="text-4xl font-extrabold text-[#0a383c] dark:text-white tabular-nums mt-1">
              {result.formatted}
            </div>
            {result.warning && (
              <div className="flex items-center gap-1.5 text-xs font-bold text-red-700 dark:text-red-300 mt-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{result.warning}</span>
              </div>
            )}
          </div>
          <div className="space-y-2 sm:w-72">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              هدفك الجامعي (What-If): <span className="tabular-nums">{targetRatio}%</span>
              <input
                type="range"
                min={60}
                max={99}
                value={targetRatio}
                onChange={(e) => setTargetRatio(Number(e.target.value))}
                className="w-full mt-1 accent-[#d4af37]"
              />
            </label>
            {neededBoost !== null && (
              <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                {neededBoost === 0
                  ? 'ممتاز! حققت هدفك الموزون الحالي.'
                  : `تحتاج رفع الموزونة بمقدار +${neededBoost.toFixed(2)}% للوصول إلى الهدف.`}
              </div>
            )}
            <button
              type="button"
              onClick={askCoach}
              disabled={coachLoading || !result.valid}
              className="w-full min-h-[46px] rounded-xl bg-[#0f5257] hover:bg-[#0a383c] text-white text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {coachLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              استشر مستشار القبول الذكي
            </button>
          </div>
        </div>

        {coach && (
          <div className="rounded-xl border border-[#d4af37] bg-[#fcf8eb] dark:bg-[#221c0c] p-5 space-y-3 text-sm">
            <div className="font-bold text-[#8a6d14] dark:text-[#e7c85c]">
              خطة مستشار القبول الجامعي (الاختبار ذو الأولوية: {coach.priorityExam} · {coach.dailyMinutes} دقيقة يومياً)
            </div>
            <p className="text-slate-800 dark:text-slate-200 leading-relaxed">{coach.gapAnalysis}</p>
            <ul className="list-disc pr-5 space-y-1.5 text-slate-700 dark:text-slate-300">
              {coach.weeklyPlan.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 48-Hour Emergency Checklist */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <CheckSquare className="w-5 h-5 text-[#166970] dark:text-[#7fd4db]" />
            <span>قائمة طوارئ 48 ساعة قبل الاختبار</span>
          </div>
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-slate-400" />
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="PIN اختياري (4 أرقام)"
              className="w-40 min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] text-xs"
            />
          </div>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {student.code
            ? `متزامنة سحابياً باسم: ${student.name} (${student.classSection}) ${syncingList ? '· جارٍ الجلب...' : ''}`
            : 'أدخل اسمك وصفك في جلسة الطالب بالأعلى لحفظ التقدم عبر الأجهزة (رمز PIN يُشفّر بـ SHA-256).'}
        </p>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {EMERGENCY_CHECKLIST_ITEMS.map((item) => {
            const done = checkedIds.includes(item.id);
            return (
              <label key={item.id} className="flex items-start gap-3 py-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() => void toggleChecklist(item.id)}
                  className="w-5 h-5 mt-0.5 accent-[#166970]"
                />
                <div className="text-sm flex-1">
                  <span className="text-xs font-bold text-[#166970] dark:text-[#7fd4db] ml-2">{item.phase}</span>
                  <span className={done ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'}>
                    {item.text}
                  </span>
                </div>
              </label>
            );
          })}
        </div>
      </section>

      {/* 5 Golden Rules */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 font-bold text-xl text-slate-900 dark:text-white">
          <BookOpen className="w-5 h-5 text-[#d4af37]" />
          <span>القواعد الذهبية الخمس داخل قاعة قياس</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {GOLDEN_RULES.map((r) => (
            <div key={r.num} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5 space-y-2">
              <div className="text-xs font-bold text-[#b58f1a] dark:text-[#e7c85c] tabular-nums">{r.num}</div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">{r.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                <MathText text={r.body} />
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
