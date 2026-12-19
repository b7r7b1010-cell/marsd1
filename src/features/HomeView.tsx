import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BookOpen,
  Calculator,
  ClipboardCheck,
  Compass,
  FolderDown,
  Gauge,
  Radar,
  RefreshCw,
  Swords,
  TimerReset,
  Trophy,
} from 'lucide-react';
import { MUFAKKIR_BANK } from '../data/mufakkirBank';
import { QUDURAT_BANK } from '../data/quduratBank';
import { TAHSILI_BANK } from '../data/tahsiliBank';
import { SPEED_BANK } from '../data/speedBank';
import { DUEL_CARDS, PANIC_BANK } from '../data/duelCards';
import { useAppStore } from '../store/useAppStore';
import { fetchCustomQuestions, fetchPublicStats, fetchTopTraps } from '../services/supabase';
import { CLOUD_CONFIG } from '../utils/config';
import { StudentBar } from '../components/StudentBar';
import type { TrackId } from '../types';

export function HomeView() {
  const setRoute = useAppStore((s) => s.setRoute);
  const badges = useAppStore((s) => s.badges);
  const xp = useAppStore((s) => s.xp);
  const leitnerCount = useAppStore((s) => s.leitnerDeck.length);

  const { data: stats } = useQuery({
    queryKey: ['public-stats'],
    queryFn: fetchPublicStats,
    staleTime: 60_000,
  });

  const { data: traps = [] } = useQuery({
    queryKey: ['top-traps'],
    queryFn: fetchTopTraps,
    staleTime: 60_000,
  });

  const { data: customQuestions = [] } = useQuery({
    queryKey: ['custom-questions'],
    queryFn: fetchCustomQuestions,
    staleTime: 120_000,
  });

  const diagTotal =
    MUFAKKIR_BANK.length + QUDURAT_BANK.length + TAHSILI_BANK.length + customQuestions.length;
  const grandTotal = diagTotal + SPEED_BANK.length + DUEL_CARDS.length + PANIC_BANK.length;
  const topTrap = traps[0]?.trap_name || stats?.top_trap || 'إهمال الجذر السالب';
  const earnedBadges = badges.filter((b) => b.earned).length;

  const diagnosticTracks: { id: TrackId; title: string; meta: string; desc: string; count: number }[] = [
    {
      id: 'all',
      title: 'الاختبار التشخيصي الشامل',
      meta: 'كمي · لفظي · تحصيلي',
      desc: 'قِس مستواك العام في 5 أو 8 أسئلة مع مخطط عنكبوتي وخطة علاجية لـ 7 أيام.',
      count: diagTotal,
    },
    {
      id: 'mufakkir',
      title: 'تجميعات ورقي المفكر',
      meta: 'إصدار 1446-1447هـ',
      desc: 'مقارنات كمية وهندسة واستيعاب مقروء وخطأ سياقي بالنقر المباشر على الكلمة.',
      count: MUFAKKIR_BANK.length,
    },
    {
      id: 'qudurat',
      title: 'تأسيس القدرات العامة',
      meta: 'كمي ولفظي متوازن',
      desc: 'قوانين النسب والأعمار والتناظر وإكمال الجمل مع سبب استبعاد كل خيار خاطئ.',
      count: QUDURAT_BANK.length,
    },
    {
      id: 'tahsili',
      title: 'التحصيلي العلمي',
      meta: 'رياضيات · فيزياء · كيمياء · أحياء',
      desc: 'مشتقات ونهايات وتهجين كيميائي وقوانين كهرباء بعرض علمي دقيق عبر KaTeX.',
      count: TAHSILI_BANK.length,
    },
  ];

  const educationalItems = [
    {
      title: 'رادار فخاخ التسرع وصندوق لايتنر',
      desc: 'تدريب موجّه على أكثر الفخاخ تكراراً بالمدرسة مع مراجعة متباعدة (1 → 3 → 7 أيام).',
      meta: leitnerCount > 0 ? `${leitnerCount} بطاقة بانتظار المراجعة` : 'تشخيص الأخطاء المتكررة',
      icon: Radar,
      action: () => setRoute('traps'),
    },
    {
      title: 'القواعد الذهبية الخمس',
      desc: 'خلاصة استراتيجيات قياس في إدارة الوقت والمقارنات الكمية والتناظر اللفظي.',
      meta: 'دليل سريع قبل الاختبار',
      icon: BookOpen,
      action: () => setRoute('learn'),
    },
    {
      title: 'مكتبة الحقائب التدريبية',
      desc: 'أربع حقائب رسمية على Google Drive مع إرسال مباشر بالبريد وإيصال حالة صادق.',
      meta: 'الكمي · اللفظي · التحصيلي · التجميعات',
      icon: FolderDown,
      action: () => setRoute('bags'),
    },
  ];

  const competitionItems = [
    {
      title: 'تحدي الـ 60 ثانية',
      desc: 'إجابات سريعة متتالية مع سلسلة Combo ومولّد مسائل لا نهائي ولوحة صدارة Top-10.',
      meta: `${SPEED_BANK.length} سؤالاً + توليد لا نهائي`,
      icon: Gauge,
      action: () => setRoute('speed'),
    },
    {
      title: 'حلبة التحدي الثنائية',
      desc: 'منافسة مباشرة بين طالبين بنظام ساعة الشطرنج (01:30 لكل لاعب) مع الحل والاختصار.',
      meta: `${DUEL_CARDS.length} بطاقة تحدي`,
      icon: Swords,
      action: () => setRoute('duel'),
    },
    {
      title: 'محاكي الدقائق الخمس الأخيرة',
      desc: 'تدريب عملي على ضبط الأعصاب وحسم القرار في آخر خمس دقائق من قاعة قياس.',
      meta: `${PANIC_BANK.length} سؤالاً · ضغط زمني`,
      icon: TimerReset,
      action: () => setRoute('panic'),
    },
  ];

  return (
    <div className="space-y-10">
      {/* Executive Editorial Hero */}
      <section className="rounded-3xl bg-[#0f5257] dark:bg-[#0d3337] text-white p-7 sm:p-11 relative overflow-hidden">
        <svg
          viewBox="0 0 360 360"
          className="hidden lg:block pointer-events-none absolute -left-16 -top-10 w-[380px] h-[380px] opacity-[0.11]"
          aria-hidden="true"
        >
          <circle cx="180" cy="180" r="150" fill="none" stroke="#f3e3a3" strokeWidth="1.5" />
          <circle cx="180" cy="180" r="105" fill="none" stroke="#d4eaec" strokeWidth="1.2" strokeDasharray="6 6" />
          <polygon points="180,30 310,255 50,255" fill="none" stroke="#f3e3a3" strokeWidth="1.2" />
          <rect x="105" y="105" width="150" height="150" fill="none" stroke="#d4eaec" strokeWidth="1" transform="rotate(45 180 180)" />
        </svg>

        <div className="max-w-3xl relative z-10 space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#d4eaec]">
            <span>{CLOUD_CONFIG.schoolName}</span>
            <span aria-hidden="true">·</span>
            <span>{CLOUD_CONFIG.city}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold leading-[1.2] [text-wrap:balance]">
            مرصد القدرات والتحصيلي
          </h1>
          <p className="text-base sm:text-lg text-[#e4f2f3] leading-relaxed max-w-2xl">
            منهجية تعليمية متدرجة تنقلك من <strong className="text-white">تشخيص مستواك</strong> إلى{' '}
            <strong className="text-white">كسر فخاخ التسرع</strong> ثم{' '}
            <strong className="text-white">المنافسة والتخطيط للقبول الجامعي</strong>.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setRoute('diagnostic', { track: 'all' })}
              className="min-h-[52px] px-7 rounded-xl bg-[#d4af37] hover:bg-[#c19d2b] text-[#0a383c] font-bold text-base inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <span>ابدأ الاختبار التشخيصي</span>
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setRoute('arena')}
              className="min-h-[52px] px-6 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/25 font-bold text-base inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Trophy className="w-5 h-5" />
              <span>دخول حلبة المسابقات</span>
            </button>
          </div>
        </div>
      </section>

      {/* Transparent Live Question Bank & Observatory Stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'إجمالي الأسئلة والبطاقات', val: `${grandTotal}+`, note: 'تُجدّد عشوائياً كل محاولة' },
          { label: 'أسئلة الاختبارات التشخيصية', val: diagTotal, note: customQuestions.length > 0 ? `منها ${customQuestions.length} سحابي` : 'ورقي المفكر · قدرات · تحصيلي' },
          { label: 'اختبارات تشخيصية مكتملة', val: stats?.diag_count ?? 0, note: `${stats?.total_visits ?? 0} زيارة مرصودة` },
          { label: 'رصيد تميزك بالجلسة', val: `${xp} XP`, note: `${earnedBadges}/${badges.length} أوسمة` },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5"
          >
            <div className="text-2xl sm:text-3xl font-extrabold text-[#166970] dark:text-[#7fd4db] tabular-nums">
              {item.val}
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white mt-1">
              {item.label}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {item.note}
            </div>
          </div>
        ))}
      </section>

      {/* 3-Step Pedagogical Learning Pathway */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            رحلة الطالب التعليمية داخل المرصد
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" />
            ترتيب الأسئلة والخيارات يتجدد تلقائياً في كل محاولة
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              step: '01',
              title: 'شخّص مستواك بدقة',
              desc: 'اختر مساراً تشخيصياً (5 أو 8 أسئلة) لتحصل على مخطط عنكبوتي وخطة علاجية لـ 7 أيام.',
              cta: 'ابدأ التشخيص',
              icon: ClipboardCheck,
              onClick: () => setRoute('diagnostic', { track: 'all' }),
            },
            {
              step: '02',
              title: 'تعلّم واكسر الفخاخ',
              desc: 'عالج أخطاءك عبر رادار الفخاخ وصندوق لايتنر والقواعد الذهبية والحقائب التدريبية.',
              cta: 'تصفح المحتوى التعليمي',
              icon: BookOpen,
              onClick: () => setRoute('learn'),
            },
            {
              step: '03',
              title: 'نافس واستعد للقبول',
              desc: 'ارفع سرعتك في تحديات الوقت ثم احسب نسبتك الموزونة واستشر مستشار القبول الذكي.',
              cta: 'دخول المسابقات',
              icon: Trophy,
              onClick: () => setRoute('arena'),
            },
          ].map((st) => {
            const Icon = st.icon;
            return (
              <div
                key={st.step}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0c1619] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#b58f1a] dark:text-[#e7c85c] tabular-nums">
                      المرحلة {st.step}
                    </span>
                    <Icon className="w-5 h-5 text-[#166970] dark:text-[#7fd4db]" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{st.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{st.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={st.onClick}
                  className="text-sm font-bold text-[#0f5257] dark:text-[#7fd4db] inline-flex items-center gap-1 hover:underline self-start"
                >
                  <span>{st.cta}</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Top School Trap Banner */}
      <section className="rounded-2xl border border-[#e6cf85] dark:border-[#6e5a1d] bg-[#fcf8eb] dark:bg-[#1f1a0c] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#d4af37]/20 text-[#8a6d14] dark:text-[#f3e3a3] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-bold text-[#8a6d14] dark:text-[#e7c85c] mb-0.5">
              أكثر فخ تسرع تكراراً في المدرسة الآن
            </div>
            <div className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {topTrap}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setRoute('traps', { trap: topTrap })}
          className="min-h-[48px] px-5 rounded-xl bg-[#0f5257] hover:bg-[#0a383c] text-white font-bold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <Radar className="w-4 h-4" />
          <span>اكسر الفخ الآن</span>
        </button>
      </section>

      {/* Unified Student Session */}
      <StudentBar />

      {/* Pillar 1: Diagnostic Exams */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-[#166970] dark:text-[#7fd4db]">القسم الأول · التقييم والقياس</div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
              الاختبارات التشخيصية الذكية
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            تغطي رسوم SVG هندسية ومعادلات KaTeX
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {diagnosticTracks.map((tr) => (
            <button
              key={tr.id}
              type="button"
              onClick={() => setRoute('diagnostic', { track: tr.id })}
              className="text-right group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] hover:border-[#166970] dark:hover:border-[#5bc0c8] p-6 transition-colors flex flex-col justify-between gap-4 min-h-[164px]"
            >
              <div className="space-y-2">
                <div className="text-xs text-[#166970] dark:text-[#7fd4db] font-medium tabular-nums">
                  {tr.meta} · {tr.count} سؤالاً في البنك
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white group-hover:text-[#166970] dark:group-hover:text-[#7fd4db] transition-colors">
                  {tr.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {tr.desc}
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0f5257] dark:text-[#e7c85c]">
                <span>دخول الاختبار</span>
                <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Pillar 2: Educational Content & Remediation */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-[#166970] dark:text-[#7fd4db]">القسم الثاني · الفهم والتأسيس</div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
              المحتوى التعليمي والعلاجي
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setRoute('learn')}
            className="text-xs font-bold text-[#0f5257] dark:text-[#7fd4db] hover:underline"
          >
            فتح المركز التعليمي كاملاً
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {educationalItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                type="button"
                onClick={item.action}
                className="text-right group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] hover:border-[#166970] dark:hover:border-[#5bc0c8] p-5 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="w-11 h-11 rounded-xl bg-[#eef7f8] dark:bg-[#153439] text-[#166970] dark:text-[#7fd4db] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-[#166970] dark:group-hover:text-[#7fd4db]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.desc}</p>
                </div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{item.meta}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Pillar 3: Competitions & Time Arena */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-[#b58f1a] dark:text-[#e7c85c]">القسم الثالث · الإثارة والسرعة</div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
              المسابقات والتحدي المباشر
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setRoute('arena')}
            className="text-xs font-bold text-[#b58f1a] dark:text-[#e7c85c] hover:underline"
          >
            دخول حلبة المسابقات
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {competitionItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                type="button"
                onClick={item.action}
                className="text-right group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] hover:border-[#d4af37] p-5 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="w-11 h-11 rounded-xl bg-[#fcf8eb] dark:bg-[#231d0c] text-[#b58f1a] dark:text-[#e7c85c] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-[#b58f1a] dark:group-hover:text-[#e7c85c]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.desc}</p>
                </div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">{item.meta}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Pillar 4: Admission Planning CTA */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#eef7f8] dark:bg-[#153439] text-[#166970] dark:text-[#7fd4db] flex items-center justify-center shrink-0">
            <Calculator className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-bold text-[#166970] dark:text-[#7fd4db]">القسم الرابع · التخطيط للقبول</div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              حاسبة النسبة الموزونة وقائمة طوارئ 48 ساعة
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              قوالب الجامعات السعودية (الصحي/الهندسي، KFUPM، عبدالعزيز، الإداري) مع مستشار قبول بالذكاء الاصطناعي وقائمة تجهيز متزامنة سحابياً.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setRoute('calculator')}
          className="min-h-[50px] px-6 rounded-xl bg-[#0f5257] hover:bg-[#0a383c] text-white font-bold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <span>افتح التخطيط</span>
          <ArrowLeft className="w-4 h-4" />
        </button>
      </section>

      {/* Badges progress summary */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#d4af37]" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">أوسمة التميز في الجلسة</h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {earnedBadges} / {badges.length} مكتسبة · {xp} XP
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {badges.map((b) => (
            <div
              key={b.id}
              className={`rounded-xl border p-3.5 text-center transition-colors ${
                b.earned
                  ? 'border-[#d4af37] bg-[#fcf8eb] dark:bg-[#231d0c] text-slate-900 dark:text-white'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0d181b] opacity-65 text-slate-600 dark:text-slate-400'
              }`}
            >
              <Compass className={`w-5 h-5 mx-auto mb-1.5 ${b.earned ? 'text-[#b58f1a] dark:text-[#e7c85c]' : 'text-slate-400'}`} />
              <div className="text-sm font-bold">{b.title}</div>
              <div className="text-[11px] mt-1 leading-snug">{b.description}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
        <span>محتوى تعليمي موثق لطلاب ثانوية الأمير عبدالمجيد الأولى بجدة.</span>
        <button
          type="button"
          onClick={() => setRoute('admin')}
          className="hover:text-[#166970] dark:hover:text-[#7fd4db] font-medium underline underline-offset-4"
        >
          بوابة المشرف التحليلية وإدارة بنك الأسئلة
        </button>
      </div>
    </div>
  );
}
