import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Calculator,
  ClipboardCheck,
  Compass,
  Gauge,
  Radar,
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

export function HomeView() {
  const setRoute = useAppStore((s) => s.setRoute);
  const badges = useAppStore((s) => s.badges);
  const xp = useAppStore((s) => s.xp);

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
  const hasProgress = xp > 0 || earnedBadges > 0;

  const quickPaths = [
    {
      title: 'الاختبار التشخيصي',
      meta: `${diagTotal} سؤالاً تشخيصياً`,
      icon: ClipboardCheck,
      onClick: () => setRoute('diagnostic', { track: 'all' }),
    },
    {
      title: 'كسر الفخاخ',
      meta: 'رادار الأخطاء والمراجعة',
      icon: Radar,
      onClick: () => setRoute('traps'),
    },
    {
      title: 'تحدي 60 ثانية',
      meta: `${SPEED_BANK.length}+ سؤال سرعة`,
      icon: Gauge,
      onClick: () => setRoute('speed'),
    },
    {
      title: 'حاسبة الموزونة',
      meta: 'قوالب الجامعات والطوارئ',
      icon: Calculator,
      onClick: () => setRoute('calculator'),
    },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 1. Compact Executive Hero */}
      <section className="rounded-3xl bg-[#0f5257] dark:bg-[#0d3337] text-white p-6 sm:p-9 relative overflow-hidden">
        <svg
          viewBox="0 0 360 360"
          className="hidden md:block pointer-events-none absolute -left-14 -top-10 w-[320px] h-[320px] opacity-[0.11]"
          aria-hidden="true"
        >
          <circle cx="180" cy="180" r="150" fill="none" stroke="#f3e3a3" strokeWidth="1.5" />
          <circle cx="180" cy="180" r="105" fill="none" stroke="#d4eaec" strokeWidth="1.2" strokeDasharray="6 6" />
          <polygon points="180,30 310,255 50,255" fill="none" stroke="#f3e3a3" strokeWidth="1.2" />
        </svg>

        <div className="max-w-2xl relative z-10 space-y-4">
          <div className="text-xs sm:text-sm text-[#d4eaec]">
            {CLOUD_CONFIG.schoolName} · {CLOUD_CONFIG.city}
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold leading-[1.2] [text-wrap:balance]">
            مرصد القدرات والتحصيلي
          </h1>
          <p className="text-sm sm:text-base text-[#e4f2f3] leading-relaxed">
            رحلة تعليمية مختصرة: <strong className="text-white">شخّص مستواك</strong>، ثم{' '}
            <strong className="text-white">اكسر فخاخ التسرع</strong>، واختم بـ{' '}
            <strong className="text-white">التحدي والتخطيط للقبول</strong>.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => setRoute('diagnostic', { track: 'all' })}
              className="min-h-[48px] px-6 rounded-xl bg-[#d4af37] hover:bg-[#c19d2b] text-[#0a383c] font-bold text-sm sm:text-base inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <span>ابدأ الاختبار التشخيصي</span>
              <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <button
              type="button"
              onClick={() => setRoute('arena')}
              className="min-h-[48px] px-5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/25 font-bold text-sm sm:text-base inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Trophy className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>حلبة المسابقات</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. Fast 2x2 Action Grid */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {quickPaths.map((p) => {
          const Icon = p.icon;
          return (
            <button
              key={p.title}
              type="button"
              onClick={p.onClick}
              className="text-right group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] hover:border-[#166970] dark:hover:border-[#7fd4db] p-4 sm:p-5 transition-colors flex flex-col gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-[#eef7f8] dark:bg-[#153439] text-[#166970] dark:text-[#7fd4db] flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white group-hover:text-[#166970] dark:group-hover:text-[#7fd4db] transition-colors">
                  {p.title}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                  {p.meta}
                </div>
              </div>
            </button>
          );
        })}
      </section>

      {/* 3. Top Common Trap Card */}
      <section className="rounded-2xl border border-[#e6cf85] dark:border-[#6e5a1d] bg-[#fcf8eb] dark:bg-[#1f1a0c] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#d4af37]/20 text-[#7a5e08] dark:text-[#f0d36e] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#7a5e08] dark:text-[#f0d36e]">
              أكثر فخ تسرع تكراراً اليوم
            </div>
            <div className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
              {topTrap}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setRoute('traps', { trap: topTrap })}
          className="min-h-[44px] px-5 rounded-xl bg-[#0f5257] hover:bg-[#0a383c] text-white font-bold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <Radar className="w-4 h-4" />
          <span>اكسر الفخ الآن</span>
        </button>
      </section>

      {/* 4. Compact Horizontal Badges Carousel */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[#d4af37]" />
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              أوسمة التميّز
            </h2>
          </div>
          {hasProgress ? (
            <span className="text-xs font-bold text-[#166970] dark:text-[#7fd4db] tabular-nums">
              {earnedBadges} من {badges.length} · {xp} نقطة تميّز
            </span>
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              أكمل أول اختبار لكسب الأوسمة
            </span>
          )}
        </div>
        <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1 -mx-1 px-1">
          {badges.map((b) => (
            <div
              key={b.id}
              title={b.description}
              className={`shrink-0 flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border transition-colors ${
                b.earned
                  ? 'border-[#d4af37] bg-[#fcf8eb] dark:bg-[#231d0c] text-slate-900 dark:text-white'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0d181b] text-slate-600 dark:text-slate-400'
              }`}
            >
              <Compass
                className={`w-4 h-4 shrink-0 ${
                  b.earned ? 'text-[#7a5e08] dark:text-[#f0d36e]' : 'text-slate-400'
                }`}
              />
              <span className="text-xs sm:text-sm font-bold whitespace-nowrap">{b.title}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Compact 2-Line Platform Summary & Quiet Admin Link */}
      <footer className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
        <div className="space-y-0.5 tabular-nums">
          <div>
            بنك متجدد يضم <strong className="text-slate-700 dark:text-slate-200">{grandTotal}+</strong> سؤالاً وبطاقة، منها{' '}
            <strong className="text-slate-700 dark:text-slate-200">{diagTotal}</strong> سؤالاً تشخيصياً
            {customQuestions.length > 0 ? ` (${customQuestions.length} سحابي)` : ''}.
          </div>
          {(stats?.diag_count ?? 0) > 0 && (
            <div>
              إجمالي الجلسات المكتملة في المدرسة: {stats?.diag_count} اختباراً تشخيصياً · {stats?.total_visits} زيارة.
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setRoute('admin')}
          className="self-start sm:self-center text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-[#166970] dark:hover:text-[#7fd4db] underline underline-offset-4 shrink-0"
        >
          بوابة المشرف
        </button>
      </footer>
    </div>
  );
}
