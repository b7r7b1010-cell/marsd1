import { useEffect, useState } from 'react';
import {
  Calculator,
  AlertTriangle,
  Sparkles,
  Loader2,
  Lock,
  CheckSquare,
  CloudCheck,
  RefreshCw,
} from 'lucide-react';
import { EMERGENCY_CHECKLIST_ITEMS } from '../data/duelCards';
import { UNIVERSITY_TEMPLATES } from '../utils/config';
import { calculateWeightedRatio, hashPin } from '../utils/logic';
import { requestTargetCoach } from '../services/ai';
import { getStudentChecklistCloud, upsertStudentChecklistCloud } from '../services/supabase';
import { useAppStore } from '../store/useAppStore';

type PlannerTab = 'ratio' | 'emergency';

function getPhaseBadgeClass(phase: string): string {
  if (phase.includes('48')) {
    return 'bg-[#eef7f8] text-[#0f5257] dark:bg-[#153439] dark:text-[#7fd4db]';
  }
  if (phase.includes('24')) {
    return 'bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200';
  }
  if (phase.includes('صباح')) {
    return 'bg-sky-50 text-sky-900 dark:bg-sky-950/50 dark:text-sky-200';
  }
  return 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200';
}

function renderEmergencyText(text: string) {
  if (!text.includes('(7-8 ساعات)')) return text;
  const [before, after] = text.split('(7-8 ساعات)');
  return (
    <>
      {before}(<span dir="ltr" className="tabular-nums">7–8</span> ساعات){after}
    </>
  );
}

export function CalculatorView() {
  const student = useAppStore((s) => s.student);
  const updateStudent = useAppStore((s) => s.updateStudent);
  const lastDiagnostic = useAppStore((s) => s.lastDiagnostic);
  const pushToast = useAppStore((s) => s.pushToast);

  const [activeTab, setActiveTab] = useState<PlannerTab>('ratio');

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
  const [cloudSavedAt, setCloudSavedAt] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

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

  const fetchChecklistWithPin = async (pinHashOverride?: string | null) => {
    if (!student.code) return;
    setSyncingList(true);
    setPinError(null);
    const res = await getStudentChecklistCloud(student.code, pinHashOverride ?? student.pinHash);
    setSyncingList(false);
    if (res.pinMismatch) {
      setPinError('الرمز السري غير مطابق لما حُفظ سابقاً.');
      return;
    }
    if (res.pinRequired) {
      setPinError('هذه القائمة محمية برمز سري — أدخل رمزك المكون من 4 أرقام للاسترجاع.');
      return;
    }
    if (res.ok) {
      setCheckedIds(res.checkedIds);
      setCloudSavedAt(true);
    }
  };

  useEffect(() => {
    if (!student.code) {
      setCloudSavedAt(false);
      return;
    }
    void fetchChecklistWithPin(student.pinHash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student.code]);

  const handleConfirmPin = async () => {
    if (!student.code) {
      pushToast('سجّل اسمك وصفك من أعلى الصفحة أولاً لحفظ أو استرجاع القائمة.', 'warning');
      return;
    }
    if (pin.length !== 4) {
      pushToast('أدخل رمزاً سرياً مكوناً من 4 أرقام.', 'warning');
      return;
    }
    const hashed = await hashPin(pin);
    updateStudent({ pinHash: hashed });
    await fetchChecklistWithPin(hashed);
  };

  const toggleChecklist = async (itemId: string) => {
    const next = checkedIds.includes(itemId)
      ? checkedIds.filter((x) => x !== itemId)
      : [...checkedIds, itemId];
    setCheckedIds(next);
    if (student.code) {
      const hashed = pin.length === 4 ? await hashPin(pin) : student.pinHash;
      const res = await upsertStudentChecklistCloud(student.code, next, {
        pinHash: hashed,
        classSection: student.classSection,
      });
      if (res.pinMismatch) {
        setPinError('الرمز السري غير مطابق — لم تُحفظ التغييرات سحابياً.');
      } else if (res.ok) {
        setPinError(null);
        setCloudSavedAt(true);
      } else {
        setCloudSavedAt(false);
        pushToast('تم التحديث في الجلسة الحالية (تعذرت المزامنة السحابية مؤقتاً).', 'warning');
      }
    }
  };

  const askCoach = async () => {
    if (!result.valid || result.ratio === null) {
      pushToast('صحح الأوزان أولاً لتساوي 100%.', 'warning');
      return;
    }
    setCoachLoading(true);
    const tpl = UNIVERSITY_TEMPLATES.find((u) => u.id === templateId);
    const tName = tpl ? (tpl.acronym ? `${tpl.name} (${tpl.acronym})` : tpl.name) : 'مخصص';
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
  const completedCount = checkedIds.length;
  const totalChecklistCount = EMERGENCY_CHECKLIST_ITEMS.length;
  const checklistPct = Math.round((completedCount / totalChecklistCount) * 100);

  const sliderBg = (val: number, min: number, max: number, color = '#166970') => {
    const pct = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
    return `linear-gradient(to right, ${color} 0%, ${color} ${pct}%, #cbd5e1 ${pct}%, #cbd5e1 100%)`;
  };

  const targetPct = ((targetRatio - 60) / (99 - 60)) * 100;

  return (
    <div className="space-y-5 scroll-mt-24">
      {/* Compact Header + 2 Clear Segmented Tabs */}
      <section className="rounded-2xl bg-white dark:bg-[#101d21] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="space-y-1">
          <div className="text-xs font-bold text-[#166970] dark:text-[#7fd4db]">
            التخطيط والاستعداد · المرحلة الرابعة
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            التخطيط للقبول وطوارئ ما قبل الاختبار
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            احسب نسبتك الموزونة حسب قوالب الجامعات السعودية، وجهّز نفسك بقائمة الساعات الأخيرة.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="أدوات التخطيط"
          className="inline-flex w-full sm:w-auto gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0b1416] border border-slate-200 dark:border-slate-800"
        >
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'ratio'}
            onClick={() => setActiveTab('ratio')}
            className={`flex-1 sm:flex-initial min-h-[42px] px-4 rounded-lg text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors ${
              activeTab === 'ratio'
                ? 'bg-[#0f5257] text-white shadow-sm'
                : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-[#142328]'
            }`}
          >
            <Calculator className="w-4 h-4 shrink-0" />
            <span>حاسبة الموزونة</span>
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'emergency'}
            onClick={() => setActiveTab('emergency')}
            className={`flex-1 sm:flex-initial min-h-[42px] px-4 rounded-lg text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors ${
              activeTab === 'emergency'
                ? 'bg-[#0f5257] text-white shadow-sm'
                : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-[#142328]'
            }`}
          >
            <CheckSquare className="w-4 h-4 shrink-0" />
            <span>قائمة طوارئ 48 ساعة</span>
            {completedCount > 0 && (
              <span
                className={`text-[11px] px-1.5 py-0.5 rounded-full tabular-nums ${
                  activeTab === 'emergency'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#eef7f8] dark:bg-[#153439] text-[#0f5257] dark:text-[#7fd4db]'
                }`}
              >
                {completedCount}/{totalChecklistCount}
              </span>
            )}
          </button>
        </div>
      </section>

      {/* Tab 1: Weighted Ratio Calculator */}
      {activeTab === 'ratio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start scroll-mt-24">
          {/* Right Column: Templates + Inputs/Sliders */}
          <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5 space-y-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-sm">
                <Calculator className="w-4 h-4 text-[#166970] dark:text-[#7fd4db]" />
                <span>قوالب الجامعات السعودية</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {UNIVERSITY_TEMPLATES.map((t) => {
                  const weightsLabel = `${t.school}/${t.qudurat}${t.tahsili > 0 ? `/${t.tahsili}` : ''}`;
                  const active = templateId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => applyTemplate(t.id)}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                        active
                          ? 'bg-[#166970] text-white border-[#166970]'
                          : 'bg-slate-50 dark:bg-[#0b1416] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#166970]'
                      }`}
                    >
                      <span>{t.name}</span>
                      {t.acronym && (
                        <bdi
                          dir="ltr"
                          className={`text-[11px] font-extrabold ${
                            active ? 'text-[#f3e3a3]' : 'text-[#7a5e08] dark:text-[#f0d36e]'
                          }`}
                        >
                          ({t.acronym})
                        </bdi>
                      )}
                      <span
                        dir="ltr"
                        className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-white dark:bg-[#101d21] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {weightsLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                نسب القبول استرشادية — تحقق سنوياً من بوابة القبول الرسمية لكل جامعة.
              </p>
            </div>

            <div className="space-y-3.5">
              {[
                { label: 'الثانوية العامة', score: schoolScore, setScore: setSchoolScore, weight: schoolW, setWeight: setSchoolW },
                { label: 'القدرات العامة', score: quduratScore, setScore: setQuduratScore, weight: quduratW, setWeight: setQuduratW },
                { label: 'التحصيلي العلمي', score: tahsiliScore, setScore: setTahsiliScore, weight: tahsiliW, setWeight: setTahsiliW },
              ].map((f) => (
                <div
                  key={f.label}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1416] p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{f.label}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-extrabold text-[#166970] dark:text-[#7fd4db] tabular-nums">
                        <bdi dir="ltr">{f.score}%</bdi>
                      </span>
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <span>الوزن</span>
                        <input
                          type="number"
                          lang="en"
                          dir="ltr"
                          inputMode="numeric"
                          min={0}
                          max={100}
                          value={f.weight}
                          onChange={(e) => f.setWeight(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                          className="w-16 min-h-[34px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101d21] text-center text-sm font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#166970]"
                        />
                        <bdi dir="ltr">%</bdi>
                      </label>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <input
                      type="range"
                      dir="ltr"
                      min={0}
                      max={100}
                      value={f.score}
                      onChange={(e) => f.setScore(Number(e.target.value))}
                      aria-label={`درجة ${f.label}`}
                      className="w-full obs-slider"
                      style={{ background: sliderBg(f.score, 0, 100, '#166970') }}
                    />
                    <div dir="ltr" className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                      <span>0%</span>
                      <span>100%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Left Column: Sticky Live Result & What-If Simulator */}
          <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
            <div className="rounded-2xl border border-[#d4eaec] dark:border-[#1e4a4f] bg-[#eef7f8] dark:bg-[#132c30] p-5 space-y-4">
              <div>
                <div className="text-xs font-bold text-[#0f5257] dark:text-[#7fd4db]">
                  النسبة الموزونة التقديرية
                </div>
                <div className="text-4xl sm:text-5xl font-extrabold text-[#0a383c] dark:text-white tabular-nums mt-1">
                  <bdi dir="ltr">{result.formatted}</bdi>
                </div>
                {result.warning && (
                  <div className="flex items-center gap-1.5 text-xs font-bold text-red-700 dark:text-red-300 mt-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{result.warning}</span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[#c5e2e5] dark:border-[#1f4d52] space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
                  <span>محاكي الهدف الجامعي</span>
                  <span className="text-sm font-extrabold text-[#7a5e08] dark:text-[#f0d36e] tabular-nums">
                    <bdi dir="ltr">{targetRatio}%</bdi>
                  </span>
                </div>
                <div className="space-y-1">
                  <input
                    type="range"
                    dir="ltr"
                    min={60}
                    max={99}
                    value={targetRatio}
                    onChange={(e) => setTargetRatio(Number(e.target.value))}
                    aria-label="الهدف الجامعي"
                    className="w-full obs-slider obs-slider-gold"
                    style={{
                      background: `linear-gradient(to right, #d4af37 0%, #d4af37 ${targetPct}%, #cbd5e1 ${targetPct}%, #cbd5e1 100%)`,
                    }}
                  />
                  <div dir="ltr" className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>60%</span>
                    <span>99%</span>
                  </div>
                </div>
                {neededBoost !== null && (
                  <div className="text-xs font-medium text-slate-700 dark:text-slate-200">
                    {neededBoost === 0 ? (
                      'ممتاز! نسبتك الحالية تحقق الهدف المحدد.'
                    ) : (
                      <>
                        تحتاج رفع الموزونة بمقدار{' '}
                        <bdi dir="ltr" className="font-bold tabular-nums">
                          +{neededBoost.toFixed(2)}%
                        </bdi>{' '}
                        للوصول إلى هدفك.
                      </>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={askCoach}
                disabled={coachLoading || !result.valid}
                className="w-full min-h-[48px] rounded-xl bg-[#0f5257] hover:bg-[#0a383c] text-white text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
              >
                {coachLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                استشر مستشار القبول الذكي
              </button>
            </div>

            {coach && (
              <div className="rounded-2xl border border-[#e6cf85] dark:border-[#6e5a1d] bg-[#fcf8eb] dark:bg-[#221c0c] p-5 space-y-3 text-sm">
                <div className="font-bold text-[#7a5e08] dark:text-[#f0d36e]">
                  خطة مستشار القبول (الأولوية: {coach.priorityExam} ·{' '}
                  <span className="tabular-nums">{coach.dailyMinutes}</span> دقيقة يومياً)
                </div>
                <p className="text-slate-800 dark:text-slate-200 leading-relaxed">{coach.gapAnalysis}</p>
                <ul className="list-disc pr-5 space-y-1.5 text-slate-700 dark:text-slate-300">
                  {coach.weeklyPlan.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Tab 2: 48-Hour Emergency Checklist */}
      {activeTab === 'emergency' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5 sm:p-6 space-y-5 scroll-mt-24">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                قائمة طوارئ 48 ساعة قبل الاختبار
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                أدخل اسمك وصفك بالأعلى لحفظ قائمتك عبر الأجهزة، مع رمز سري اختياري لحماية خصوصيتك.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {student.code && (
                <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold bg-[#eef7f8] dark:bg-[#153439] text-[#0f5257] dark:text-[#7fd4db]">
                  {syncingList ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CloudCheck className="w-3.5 h-3.5" />
                  )}
                  <span>{cloudSavedAt ? 'محفوظ سحابياً' : 'جارٍ المزامنة'}</span>
                </span>
              )}
            </div>
          </div>

          {/* Visual Progress Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-700 dark:text-slate-200 tabular-nums">
                {completedCount} من {totalChecklistCount} مكتملة
              </span>
              <span className="text-[#166970] dark:text-[#7fd4db] tabular-nums">
                <bdi dir="ltr">{checklistPct}%</bdi>
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#166970] transition-all duration-300"
                style={{ width: `${checklistPct}%` }}
              />
            </div>
          </div>

          {/* Integrated PIN Save / Retrieve Bar */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <Lock className="w-4 h-4 text-[#166970] dark:text-[#7fd4db] shrink-0" />
              <span>
                {student.code ? (
                  <>
                    الطالب: <strong className="text-slate-900 dark:text-white">{student.name}</strong> (
                    <bdi dir="ltr" className="tabular-nums">{student.classSection}</bdi>)
                  </>
                ) : (
                  'يمكنك تفعيل رمز سري من 4 أرقام لحفظ واسترجاع قائمتك.'
                )}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="password"
                inputMode="numeric"
                lang="en"
                dir="ltr"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="رمز 4 أرقام"
                className="w-32 min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101d21] text-xs font-bold text-center tracking-widest tabular-nums focus:outline-none focus:ring-2 focus:ring-[#166970]"
              />
              <button
                type="button"
                onClick={() => void handleConfirmPin()}
                className="min-h-[40px] px-3.5 rounded-lg bg-[#0f5257] hover:bg-[#0a383c] text-white text-xs font-bold whitespace-nowrap transition-colors"
              >
                تأكيد الرمز / استرجاع
              </button>
            </div>
          </div>

          {pinError && (
            <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 px-4 py-2.5 text-xs font-bold text-red-700 dark:text-red-300">
              {pinError}
            </div>
          )}

          {/* Checklist Rows with Soft Colored Phase Badges */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {EMERGENCY_CHECKLIST_ITEMS.map((item) => {
              const done = checkedIds.includes(item.id);
              return (
                <label
                  key={item.id}
                  className="flex items-start gap-3 py-3.5 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-[#0d181b] px-2 -mx-2 rounded-lg transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => void toggleChecklist(item.id)}
                    className="w-5 h-5 mt-0.5 accent-[#166970] shrink-0 rounded"
                  />
                  <div className="flex flex-wrap items-center gap-2 text-sm flex-1 leading-relaxed">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap shrink-0 ${getPhaseBadgeClass(item.phase)}`}
                    >
                      {item.phase}
                    </span>
                    <span className={done ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-800 dark:text-slate-200'}>
                      {renderEmergencyText(item.text)}
                    </span>
                  </div>
                </label>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
