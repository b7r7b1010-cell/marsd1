import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { Radar } from 'react-chartjs-2';
import { QRCodeSVG } from 'qrcode.react';
import {
  Volume2,
  Lightbulb,
  Sparkles,
  PenTool,
  ChevronRight,
  ChevronLeft,
  Printer,
  Share2,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Loader2,
  Send,
  Layers,
  BookOpen,
  Compass,
  FlaskConical,
  Sigma,
} from 'lucide-react';
import {
  BUILTIN_QUESTIONS,
  getTrackCounts,
  selectBalancedQuizQuestions,
} from '../data';
import { DEFAULT_BAGS } from '../data/duelCards';
import { useAppStore } from '../store/useAppStore';
import {
  createSharedReportCloud,
  fetchCustomQuestions,
  fetchPublicSettings,
  incrementTrapCloud,
  recordVisitCloud,
} from '../services/supabase';
import { requestSocraticHint, requestTrapTutor } from '../services/ai';
import { dispatchBagEmail } from '../services/mailer';
import { evaluateDiagnostic, shuffleQuestionOptions } from '../utils/logic';
import { playSfx, speakArabic } from '../utils/runtime';
import { MathText } from '../components/MathText';
import { GeometrySvg } from '../components/GeometrySvg';
import { VectorScratchpad } from '../components/VectorScratchpad';
import type { AiTrapTutorResponse, ShuffledQuestion, TrackId } from '../types';

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

const ARABIC_LABELS = ['أ', 'ب', 'ج', 'د'];

export function DiagnosticView() {
  const diagnosticTrack = useAppStore((s) => s.diagnosticTrack);
  const student = useAppStore((s) => s.student);
  const muted = useAppStore((s) => s.muted);
  const demoMode = useAppStore((s) => s.demoMode);
  const setRoute = useAppStore((s) => s.setRoute);
  const setLastDiagnostic = useAppStore((s) => s.setLastDiagnostic);
  const lastDiagnostic = useAppStore((s) => s.lastDiagnostic);
  const addLeitnerMistake = useAppStore((s) => s.addLeitnerMistake);
  const awardBadge = useAppStore((s) => s.awardBadge);
  const enqueueRetry = useAppStore((s) => s.enqueueRetry);
  const pushToast = useAppStore((s) => s.pushToast);

  const [track, setTrack] = useState<TrackId>(diagnosticTrack);
  const [questionCount, setQuestionCount] = useState<5 | 8 | 10>(5);
  const [quiz, setQuiz] = useState<ShuffledQuestion[] | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showScratchpad, setShowScratchpad] = useState(false);
  const [socraticHint, setSocraticHint] = useState<Record<string, string>>({});
  const [hintLoading, setHintLoading] = useState(false);
  const [tutorData, setTutorData] = useState<Record<string, AiTrapTutorResponse>>({});
  const [tutorLoading, setTutorLoading] = useState(false);
  const [similarChoice, setSimilarChoice] = useState<Record<string, number>>({});
  const [mailEmail, setMailEmail] = useState(student.email || '');
  const [mailSending, setMailSending] = useState(false);
  const [mailStatus, setMailStatus] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);

  const { data: customQuestions = [] } = useQuery({
    queryKey: ['custom-questions'],
    queryFn: fetchCustomQuestions,
    staleTime: 120_000,
  });

  const { data: publicSettings } = useQuery({
    queryKey: ['public-settings'],
    queryFn: fetchPublicSettings,
    staleTime: 120_000,
  });

  const allQuestions = useMemo(
    () => [...BUILTIN_QUESTIONS, ...customQuestions],
    [customQuestions]
  );

  const trackCounts = useMemo(() => getTrackCounts(allQuestions), [allQuestions]);

  const startQuiz = () => {
    const chosen = selectBalancedQuizQuestions(allQuestions, track, questionCount);
    const prepared = chosen.map((q) => shuffleQuestionOptions(q));
    setQuiz(prepared);
    setCurrentIndex(0);
    setAnswers({});
    setSocraticHint({});
    setTutorData({});
    setSimilarChoice({});
    setFinished(false);
    setShareUrl(null);
    setMailStatus(null);
  };

  const currentQ = quiz ? quiz[currentIndex] : null;
  const chosenForCurrent = currentQ ? answers[currentQ.id] : undefined;
  const isAnswered = chosenForCurrent !== undefined;
  const isCorrect = currentQ && isAnswered ? chosenForCurrent === currentQ.displayCorrect : false;

  const selectAnswer = (q: ShuffledQuestion, displayIdx: number) => {
    if (answers[q.id] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [q.id]: displayIdx }));
    const right = displayIdx === q.displayCorrect;
    playSfx(right ? 'correct' : 'wrong', muted);
    if (!right) {
      addLeitnerMistake({
        questionId: q.id,
        trap: q.trap,
        skill: q.skill,
        prompt: q.prompt,
      });
      if (q.trap) {
        incrementTrapCloud(q.trap).then((ok) => {
          if (!ok) enqueueRetry({ type: 'trap', payload: { trapName: q.trap } });
        });
      }
    }
  };

  const handleHint = async () => {
    if (!currentQ || hintLoading) return;
    setHintLoading(true);
    const res = await requestSocraticHint({
      prompt: currentQ.prompt,
      options: currentQ.displayOptions,
      skill: currentQ.skill,
      trap: currentQ.trap,
    });
    setHintLoading(false);
    if (res.ok && res.hint) {
      setSocraticHint((prev) => ({ ...prev, [currentQ.id]: res.hint! }));
    } else {
      pushToast(res.error || 'تعذّر توليد التلميح الذكي.', 'warning');
    }
  };

  const handleTutor = async () => {
    if (!currentQ || tutorLoading) return;
    setTutorLoading(true);
    const res = await requestTrapTutor({
      prompt: currentQ.prompt,
      options: currentQ.displayOptions,
      correctIndex: currentQ.displayCorrect,
      studentChoice: chosenForCurrent,
      trap: currentQ.trap,
      skill: currentQ.skill,
      explanation: currentQ.explanation,
    });
    setTutorLoading(false);
    if (res.ok && res.data) {
      setTutorData((prev) => ({ ...prev, [currentQ.id]: res.data! }));
    } else {
      pushToast(res.error || 'تعذّر تشغيل المعلم الذكي.', 'warning');
    }
  };

  const finishQuiz = async () => {
    if (!quiz) return;
    const evalRes = evaluateDiagnostic(quiz, answers);
    const shareToken = `rpt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    const result = {
      id: shareToken,
      track,
      ...evalRes,
      createdAt: new Date().toISOString(),
      shareToken,
    };
    setLastDiagnostic(result);
    setFinished(true);
    playSfx('win', muted);

    if (evalRes.scorePercent >= 90) awardBadge('hundred_hero');
    if (track === 'qudurat' && evalRes.scorePercent >= 75) awardBadge('mufakkir_master');
    if (quiz.some((q) => q.skill === 'المقارنة الكمية' && answers[q.id] === q.displayCorrect)) {
      awardBadge('comparison_sniper');
    }

    const trackLabelMap: Record<TrackId, string> = {
      qudurat: 'القدرات العامة',
      quant: 'القسم الكمي',
      verbal: 'القسم اللفظي',
      tahsili: 'التحصيلي العلمي',
      all: 'شامل',
    };

    const visitPayload = {
      name: student.name || 'طالب زائر',
      code: student.code,
      grade: student.grade,
      classSection: student.classSection,
      service: `تشخيصي (${trackLabelMap[track]})`,
      scoreNum: evalRes.scorePercent,
      scoreLabel: `${evalRes.correctCount}/${evalRes.total}`,
      traps: evalRes.trapsHit.join('، '),
      isDemo: demoMode,
    };
    const saved = await recordVisitCloud(visitPayload);
    if (!saved) {
      enqueueRetry({ type: 'visit', payload: visitPayload });
      pushToast('انقطع الاتصال مؤقتاً — تم حفظ النتيجة في طابور المزامنة.', 'warning');
    }

    const created = await createSharedReportCloud({
      token: shareToken,
      studentName: student.name || 'طالب المرصد',
      grade: student.grade,
      classSection: student.classSection,
      scoreNum: evalRes.scorePercent,
      skillBreakdown: evalRes.skillBreakdown,
      sevenDayPlan: evalRes.sevenDayPlan,
      traps: evalRes.trapsHit,
    });
    if (created) {
      const baseUrl = publicSettings?.prod_qr_url || window.location.origin;
      setShareUrl(`${baseUrl.replace(/\/$/, '')}/?report=${encodeURIComponent(shareToken)}`);
    } else {
      setShareUrl(`${window.location.origin}/?report=${encodeURIComponent(shareToken)}`);
    }
  };

  const handleSendReportEmail = async () => {
    if (!lastDiagnostic || mailSending) return;
    setMailSending(true);
    setMailStatus(null);
    const bagTitles = DEFAULT_BAGS.filter((b) =>
      lastDiagnostic.recommendedBags.includes(b.key)
    ).map((b) => b.title);

    const summary = `الدرجة: ${lastDiagnostic.scorePercent}% (${lastDiagnostic.correctCount}/${lastDiagnostic.total}) — أضعف المهارات: ${lastDiagnostic.weakestSkills.join('، ')}`;
    const res = await dispatchBagEmail({
      studentName: student.name || 'طالب المرصد',
      grade: student.grade,
      classSection: student.classSection,
      toEmail: mailEmail,
      folders: bagTitles,
      reportSummary: summary,
      settings: publicSettings,
    });
    setMailSending(false);
    setMailStatus(`${res.studentTitle}: ${res.studentMessage}`);
  };

  // Setup Screen — 2x2 Qiyas tracks + compact comprehensive card
  if (!quiz && !finished) {
    const primaryTrackCards: {
      id: TrackId;
      label: string;
      desc: string;
      count: number;
      icon: typeof Layers;
    }[] = [
      {
        id: 'qudurat',
        label: 'القدرات العامة',
        desc: 'اختبار متوازن يشمل القسمين الكمي واللفظي معاً.',
        count: trackCounts.qudurat,
        icon: Compass,
      },
      {
        id: 'quant',
        label: 'القسم الكمي',
        desc: 'جبر، هندسة، نسب وتناسب، ومقارنات كمية.',
        count: trackCounts.quant,
        icon: Sigma,
      },
      {
        id: 'verbal',
        label: 'القسم اللفظي',
        desc: 'تناظر لفظي، خطأ سياقي، إكمال جمل، واستيعاب مقروء.',
        count: trackCounts.verbal,
        icon: BookOpen,
      },
      {
        id: 'tahsili',
        label: 'التحصيلي العلمي',
        desc: 'رياضيات، فيزياء، كيمياء، وأحياء.',
        count: trackCounts.tahsili,
        icon: FlaskConical,
      },
    ];

    const allCard = {
      id: 'all' as TrackId,
      label: 'التشخيصي الشامل (قدرات + تحصيلي)',
      desc: 'مزيج متوازن من القسم الكمي واللفظي والتحصيلي العلمي.',
      count: trackCounts.all,
      icon: Layers,
    };

    const selectedTrackMeta =
      track === 'all'
        ? allCard
        : primaryTrackCards.find((t) => t.id === track) || primaryTrackCards[0];

    return (
      <div className="space-y-5 scroll-mt-24">
        <div className="space-y-1">
          <div className="text-xs font-bold text-[#166970] dark:text-[#7fd4db]">
            الاختبارات التشخيصية · المرحلة الأولى
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            الاختبار التشخيصي الذكي
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            أسئلة متجددة بخلط عادل للخيارات مع عرض واضح للمعادلات والرسوم الهندسية.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Right Column: 2x2 Track Grid + Compact Comprehensive Track */}
          <section className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5 space-y-3.5">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">اختر المسار التدريبي</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {primaryTrackCards.map((t) => {
                const Icon = t.icon;
                const active = track === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTrack(t.id)}
                    className={`text-right rounded-xl border p-4 transition-colors flex items-start gap-3 ${
                      active
                        ? 'border-[#166970] bg-[#eef7f8] dark:bg-[#132c30] ring-1 ring-[#166970]'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0b1416] hover:border-[#166970]'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-[#166970] text-white'
                          : 'bg-white dark:bg-[#101d21] border border-slate-200 dark:border-slate-700 text-[#166970] dark:text-[#7fd4db]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {t.label}
                        </span>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white dark:bg-[#101d21] border border-slate-200 dark:border-slate-700 text-[#0f5257] dark:text-[#7fd4db] tabular-nums shrink-0">
                          {t.count}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                        {t.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Compact Full-Width Comprehensive Option */}
            <button
              type="button"
              onClick={() => setTrack('all')}
              className={`w-full text-right rounded-xl border px-4 py-3.5 transition-colors flex items-center gap-3 ${
                track === 'all'
                  ? 'border-[#166970] bg-[#eef7f8] dark:bg-[#132c30] ring-1 ring-[#166970]'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0b1416] hover:border-[#166970]'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  track === 'all'
                    ? 'bg-[#166970] text-white'
                    : 'bg-white dark:bg-[#101d21] border border-slate-200 dark:border-slate-700 text-[#166970] dark:text-[#7fd4db]'
                }`}
              >
                <Layers className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {allCard.label}
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white dark:bg-[#101d21] border border-slate-200 dark:border-slate-700 text-[#0f5257] dark:text-[#7fd4db] tabular-nums shrink-0">
                    {allCard.count}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {allCard.desc}
                </p>
              </div>
            </button>
          </section>

          {/* Left Column: Question Count (5 / 8 / 10) & Primary CTA */}
          <section className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5 space-y-4">
            <div className="space-y-2.5">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">عدد الأسئلة</h2>
              <div className="grid grid-cols-3 gap-2">
                {([5, 8, 10] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setQuestionCount(n)}
                    className={`min-h-[46px] px-2 rounded-xl border text-sm font-bold transition-colors tabular-nums ${
                      questionCount === n
                        ? 'bg-[#166970] text-white border-[#166970]'
                        : 'bg-slate-50 dark:bg-[#0b1416] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#166970]'
                    }`}
                  >
                    {n} أسئلة
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-[#0b1416] border border-slate-200 dark:border-slate-800 p-3.5 text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">
                {selectedTrackMeta.label} · <span className="tabular-nums">{questionCount}</span> أسئلة
              </div>
              <div>تقرير مهارات فوري مع خطة علاجية لمدة 7 أيام.</div>
            </div>

            <button
              type="button"
              onClick={startQuiz}
              className="w-full min-h-[52px] rounded-xl bg-[#0f5257] hover:bg-[#0a383c] text-white font-bold text-base transition-colors"
            >
              ابدأ الاختبار
            </button>

            <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
              {student.name
                ? `الجلسة الحالية: ${student.name} (${student.classSection})`
                : 'يمكنك تسجيل اسمك من أعلى الصفحة لإظهاره في التقرير.'}
            </p>
          </section>
        </div>
      </div>
    );
  }

  // Results Screen
  if (finished && lastDiagnostic) {
    const skillLabels = Object.keys(lastDiagnostic.skillBreakdown);
    const skillScores = skillLabels.map((k) => lastDiagnostic.skillBreakdown[k].percent);

    const radarData = {
      labels: skillLabels,
      datasets: [
        {
          label: 'نسبة الإتقان (%)',
          data: skillScores,
          backgroundColor: 'rgba(22, 105, 112, 0.25)',
          borderColor: '#166970',
          pointBackgroundColor: '#d4af37',
          borderWidth: 2,
        },
      ],
    };

    const recBags = DEFAULT_BAGS.filter((b) =>
      lastDiagnostic.recommendedBags.includes(b.key)
    );

    return (
      <div className="space-y-6">
        <div className="rounded-2xl bg-[#0f5257] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 print-card">
          <div>
            <div className="text-xs text-[#d4eaec] mb-1">
              تقرير التشخيص · {student.name || 'طالب المرصد'} · {student.grade} ({student.classSection})
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              نتيجتك: <bdi dir="ltr" className="tabular-nums">{lastDiagnostic.scorePercent}%</bdi>
            </h1>
            <p className="text-sm text-[#e4f2f3] mt-1 tabular-nums">
              أجبت بشكل صحيح على {lastDiagnostic.correctCount} من أصل {lastDiagnostic.total} أسئلة.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[48px] px-4 rounded-xl bg-white text-[#0f5257] font-bold text-sm inline-flex items-center gap-2"
            >
              <Printer className="w-4 h-4" />
              طباعة البطاقة
            </button>
            <button
              type="button"
              onClick={() => {
                setQuiz(null);
                setFinished(false);
              }}
              className="min-h-[48px] px-4 rounded-xl bg-[#d4af37] text-[#0a383c] font-bold text-sm inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              محاولة جديدة
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Radar Chart */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5 print-card">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
              المخطط العنكبوتي للمهارات
            </h2>
            <div className="max-w-sm mx-auto">
              <Radar
                data={radarData}
                options={{
                  scales: {
                    r: {
                      min: 0,
                      max: 100,
                      ticks: { stepSize: 25, backdropColor: 'transparent' },
                    },
                  },
                  plugins: { legend: { display: false } },
                }}
              />
            </div>
          </div>

          {/* Printable QR Card & Parent Share */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5 flex flex-col items-center justify-center text-center gap-4 print-card">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              بطاقة QR لولي الأمر والمرشد الطلابي
            </h2>
            <div className="p-3 bg-white rounded-xl border border-slate-200">
              <QRCodeSVG value={shareUrl || window.location.origin} size={148} />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
              رابط مؤقت آمن يعرض ملخص مهارات الطالب وخطة الأيام السبعة فقط دون أي بيانات طلاب آخرين.
            </p>
            {shareUrl && (
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(shareUrl).catch(() => {});
                  pushToast('تم نسخ رابط التقرير المؤقت.', 'success');
                }}
                className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-600 text-xs font-bold inline-flex items-center gap-2 no-print"
              >
                <Share2 className="w-4 h-4" />
                نسخ رابط التقرير
              </button>
            )}
          </div>
        </div>

        {/* 7-Day Plan */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-6 print-card">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
            خطة علاجية ديناميكية لمدة 7 أيام
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            مبنية تلقائياً على أضعف مهارتين: {lastDiagnostic.weakestSkills.join(' · ')}
          </p>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {lastDiagnostic.sevenDayPlan.map((step) => (
              <div key={step.day} className="py-3 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-sm">
                <span className="font-bold text-[#166970] dark:text-[#7fd4db] w-20 shrink-0">{step.day}</span>
                <span className="font-semibold text-slate-900 dark:text-white w-44 shrink-0">{step.focus}</span>
                <span className="text-slate-600 dark:text-slate-300 flex-1">{step.task}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recommended Bags + Send Email */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-6 space-y-4 no-print">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">الحقائب الموصى بها تلقائياً</h2>
            <button
              type="button"
              onClick={() => setRoute('bags')}
              className="text-sm font-bold text-[#166970] dark:text-[#7fd4db] underline underline-offset-4"
            >
              تصفح المكتبة الكاملة
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {recBags.map((b) => (
              <div key={b.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 text-sm">
                <div className="font-bold text-slate-900 dark:text-white">{b.title}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{b.subtitle}</div>
              </div>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <input
              type="email"
              value={mailEmail}
              onChange={(e) => setMailEmail(e.target.value)}
              placeholder="أدخل بريدك لإرسال التقرير والحقائب"
              dir="ltr"
              className="flex-1 min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] text-sm"
            />
            <button
              type="button"
              onClick={handleSendReportEmail}
              disabled={mailSending}
              className="min-h-[48px] px-6 rounded-xl bg-[#166970] hover:bg-[#0f5257] text-white font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {mailSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              إرسال التقرير
            </button>
          </div>
          {mailStatus && (
            <div className="text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-[#0e1b1e] rounded-lg p-3">
              {mailStatus}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Active Question Screen
  if (!quiz || !currentQ) return null;

  const isContextual = Boolean(currentQ.contextualSentence && currentQ.contextualWords?.length);
  const currentHint = socraticHint[currentQ.id];
  const currentTutor = tutorData[currentQ.id];

  return (
    <div className="space-y-4">
      {/* Top Progress + Quick Jump */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          <span>السؤال {currentIndex + 1} من {quiz.length}</span>
          <span aria-hidden="true"> · </span>
          <span>{currentQ.skill}</span>
          <span aria-hidden="true"> · </span>
          <span>{currentQ.difficulty}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {quiz.map((q, idx) => {
            const ans = answers[q.id];
            const right = ans !== undefined && ans === q.displayCorrect;
            const wrong = ans !== undefined && ans !== q.displayCorrect;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`w-9 h-9 rounded-lg text-xs font-bold tabular-nums border transition-colors ${
                  idx === currentIndex
                    ? 'border-[#166970] bg-[#166970] text-white'
                    : right
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                      : wrong
                        ? 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                        : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101d21] text-slate-700 dark:text-slate-300'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Grid (Passage or Scratchpad on side) */}
      <div className={`grid grid-cols-1 ${currentQ.passage || showScratchpad ? 'lg:grid-cols-12' : ''} gap-5`}>
        {currentQ.passage && (
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#fcf8eb] dark:bg-[#1a1810] p-5 leading-loose text-slate-800 dark:text-slate-200">
            <div className="text-xs font-bold text-[#7a5e08] dark:text-[#f0d36e] mb-2">نص استيعاب المقروء</div>
            <p className="text-sm sm:text-base">{currentQ.passage}</p>
          </div>
        )}

        <div className={`${currentQ.passage ? 'lg:col-span-7' : showScratchpad ? 'lg:col-span-7' : ''} rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5 sm:p-7 space-y-5`}>
          {/* Action bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => speakArabic(currentQ.prompt)}
              className="min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 hover:border-[#166970]"
            >
              <Volume2 className="w-4 h-4" />
              قراءة صوتية
            </button>
            <div className="flex items-center gap-2">
              {!isAnswered && (
                <button
                  type="button"
                  onClick={handleHint}
                  disabled={hintLoading}
                  className="min-h-[40px] px-3 rounded-lg border border-[#d4af37] text-xs font-bold inline-flex items-center gap-1.5 text-[#7a5e08] dark:text-[#f0d36e] hover:bg-[#fcf8eb] dark:hover:bg-[#231e0f]"
                >
                  {hintLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lightbulb className="w-4 h-4" />}
                  تلميح ذكي
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowScratchpad((v) => !v)}
                className={`min-h-[40px] px-3 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 ${
                  showScratchpad
                    ? 'bg-[#166970] text-white border-[#166970]'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <PenTool className="w-4 h-4" />
                مسودة الحل
              </button>
            </div>
          </div>

          {/* Prompt */}
          <div className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-relaxed whitespace-pre-line">
            <MathText text={currentQ.prompt} />
          </div>

          {/* Geometry SVG */}
          {currentQ.diagramId && <GeometrySvg diagramId={currentQ.diagramId} />}

          {/* Socratic Hint Box */}
          {currentHint && (
            <div className="rounded-xl border border-[#e6cf85] dark:border-[#6e5a1d] bg-[#fcf8eb] dark:bg-[#201a0d] p-4 text-sm text-slate-800 dark:text-slate-200">
              <div className="font-bold text-[#7a5e08] dark:text-[#f0d36e] mb-1">خطوة تفكير أولى (دون كشف الإجابة):</div>
              <MathText text={currentHint} />
            </div>
          )}

          {/* Contextual Click-Word Interaction */}
          {isContextual && currentQ.contextualSentence && (
            <div className="rounded-xl bg-slate-50 dark:bg-[#0c1619] border border-slate-200 dark:border-slate-800 p-5 text-lg leading-loose text-slate-900 dark:text-white">
              {currentQ.contextualSentence.split(/(\s+)/).map((tok, i) => {
                const cleaned = tok.replace(/[.,،؛:؟]/g, '');
                const matchIdx = currentQ.displayOptions.findIndex((o) => o === cleaned);
                if (matchIdx === -1) return <span key={i}>{tok}</span>;
                const picked = chosenForCurrent === matchIdx;
                const isRightOpt = matchIdx === currentQ.displayCorrect;
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => selectAnswer(currentQ, matchIdx)}
                    className={`inline-block px-2 py-0.5 mx-0.5 rounded-lg border font-bold transition-colors ${
                      isAnswered && isRightOpt
                        ? 'bg-emerald-100 border-emerald-600 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'
                        : isAnswered && picked && !isRightOpt
                          ? 'bg-red-100 border-red-600 text-red-900 dark:bg-red-950 dark:text-red-200'
                          : 'border-[#166970]/40 bg-[#eef7f8] dark:bg-[#143034] text-[#0f5257] dark:text-[#7fd4db] hover:border-[#166970]'
                    }`}
                  >
                    {tok}
                  </button>
                );
              })}
            </div>
          )}

          {/* Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQ.displayOptions.map((opt, idx) => {
              const origIdx = currentQ.originalIndices[idx];
              const picked = chosenForCurrent === idx;
              const isRightOpt = idx === currentQ.displayCorrect;
              const wrongReason =
                isAnswered && !isRightOpt && currentQ.wrongReasons?.[origIdx];

              return (
                <button
                  key={`${currentQ.id}_${idx}`}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => selectAnswer(currentQ, idx)}
                  className={`min-h-[56px] p-4 rounded-xl border text-right transition-colors flex flex-col gap-1.5 ${
                    isAnswered && isRightOpt
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100'
                      : isAnswered && picked && !isRightOpt
                        ? 'border-red-600 bg-red-50 dark:bg-red-950/40 text-red-950 dark:text-red-100'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0c1619] hover:border-[#166970] text-slate-900 dark:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3 w-full">
                    <span className="w-8 h-8 rounded-lg bg-white dark:bg-[#101d21] border border-slate-200 dark:border-slate-700 flex items-center justify-center text-sm font-bold shrink-0">
                      {ARABIC_LABELS[idx]}
                    </span>
                    <MathText text={opt} className="text-base font-medium flex-1" />
                    {isAnswered && isRightOpt && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
                    {isAnswered && picked && !isRightOpt && <XCircle className="w-5 h-5 text-red-600 shrink-0" />}
                  </div>
                  {wrongReason && (
                    <div className="text-xs text-slate-600 dark:text-slate-300 pr-11 leading-relaxed">
                      سبب الاستبعاد: <MathText text={wrongReason} />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Feedback & AI Trap Tutor */}
          {isAnswered && (
            <div className={`rounded-xl border p-4 space-y-3 ${isCorrect ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/20' : 'border-red-200 bg-red-50/60 dark:border-red-900 dark:bg-red-950/20'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-sm text-slate-900 dark:text-white">
                  {isCorrect ? 'إجابة صحيحة وموفقة!' : `فخ التسرع المرصود: ${currentQ.trap}`}
                </div>
                {!isCorrect && (
                  <button
                    type="button"
                    onClick={handleTutor}
                    disabled={tutorLoading}
                    className="min-h-[40px] px-3.5 rounded-lg bg-[#0f5257] hover:bg-[#0a383c] text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    {tutorLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    اشرح لي بطريقة أسهل + سؤال مشابه
                  </button>
                )}
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                <MathText text={currentQ.explanation} />
              </p>

              {/* AI Trap Tutor Expanded Response */}
              {currentTutor && (
                <div className="rounded-xl border border-[#166970]/30 bg-white dark:bg-[#0d181b] p-4 space-y-3 text-sm">
                  <div>
                    <div className="font-bold text-[#166970] dark:text-[#7fd4db] mb-1">الشرح المبسّط:</div>
                    <MathText text={currentTutor.easyExplanation} />
                  </div>
                  <div className="p-3 rounded-lg bg-[#fcf8eb] dark:bg-[#231d0c] border border-[#e6cf85] dark:border-[#6e5a1d]">
                    <div className="font-bold text-[#7a5e08] dark:text-[#f0d36e] mb-0.5">اختصار قياس الذهني في 10 ثوانٍ:</div>
                    <MathText text={currentTutor.tenSecondShortcut} />
                  </div>
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="font-bold text-slate-900 dark:text-white">تحقق من فهمك (سؤال نظير جديد):</div>
                    <MathText text={currentTutor.similarQuestion.prompt} className="block font-medium" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {currentTutor.similarQuestion.options.map((op, oi) => {
                        const sPick = similarChoice[currentQ.id];
                        const done = sPick !== undefined;
                        const right = oi === currentTutor.similarQuestion.correct;
                        return (
                          <button
                            key={oi}
                            type="button"
                            disabled={done}
                            onClick={() => setSimilarChoice((p) => ({ ...p, [currentQ.id]: oi }))}
                            className={`min-h-[44px] px-3 py-2 rounded-lg border text-right text-xs font-medium ${
                              done && right
                                ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100'
                                : done && sPick === oi && !right
                                  ? 'border-red-600 bg-red-50 dark:bg-red-950/40'
                                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#101d21]'
                            }`}
                          >
                            <MathText text={op} />
                          </button>
                        );
                      })}
                    </div>
                    {similarChoice[currentQ.id] !== undefined && (
                      <div className="text-xs text-slate-600 dark:text-slate-300">
                        <MathText text={currentTutor.similarQuestion.explanation} />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-bold inline-flex items-center gap-1 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
              السابق
            </button>

            {currentIndex < quiz.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => i + 1)}
                className="min-h-[48px] px-6 rounded-xl bg-[#166970] hover:bg-[#0f5257] text-white text-sm font-bold inline-flex items-center gap-1"
              >
                التالي
                <ChevronLeft className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={finishQuiz}
                className="min-h-[48px] px-6 rounded-xl bg-[#d4af37] hover:bg-[#c19d2b] text-[#0a383c] text-sm font-bold"
              >
                إنهاء وعرض التقرير
              </button>
            )}
          </div>
        </div>

        {showScratchpad && (
          <div className="lg:col-span-5">
            <VectorScratchpad height={360} />
          </div>
        )}
      </div>
    </div>
  );
}
