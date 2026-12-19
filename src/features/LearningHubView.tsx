import { useState } from 'react';
import { BookOpen, FolderDown, Radar, Sparkles } from 'lucide-react';
import { GOLDEN_RULES } from '../data/duelCards';
import { useAppStore } from '../store/useAppStore';
import { MathText } from '../components/MathText';
import { TrapRadarView } from './TrapRadarView';
import { BagsView } from './BagsView';

type LearnSection = 'traps' | 'rules' | 'bags';

export function LearningHubView({ initialSection = 'traps' }: { initialSection?: LearnSection }) {
  const [section, setSection] = useState<LearnSection>(initialSection);
  const leitnerCount = useAppStore((s) => s.leitnerDeck.length);

  const tabs: { id: LearnSection; label: string; badge?: string; icon: typeof Radar }[] = [
    {
      id: 'traps',
      label: 'رادار الفخاخ',
      badge: leitnerCount > 0 ? String(leitnerCount) : undefined,
      icon: Radar,
    },
    { id: 'rules', label: 'القواعد الذهبية', icon: BookOpen },
    { id: 'bags', label: 'الحقائب التدريبية', icon: FolderDown },
  ];

  return (
    <div className="space-y-5 scroll-mt-24">
      {/* Compact Header + Sleek Segmented Tabs */}
      <section className="rounded-2xl bg-white dark:bg-[#101d21] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-bold text-[#166970] dark:text-[#7fd4db]">
              الركن التعليمي والعلاجي · المرحلة الثانية
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              المحتوى التعليمي وكسر الفخاخ
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              عالج أكثر أخطاء التسرع شيوعاً، وراجع القواعد الذهبية، وحمّل الحقائب الرسمية قبل دخول المنافسات.
            </p>
          </div>
          <span className="self-start shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold bg-[#fcf8eb] dark:bg-[#231d0c] border border-[#e6cf85] dark:border-[#6e5a1d] text-[#7a5e08] dark:text-[#f0d36e]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>تكرار متباعد: 1 ← 3 ← 7 أيام</span>
          </span>
        </div>

        {/* Sleek ~48px Segmented Tabs */}
        <div
          role="tablist"
          aria-label="أقسام المحتوى التعليمي"
          className="inline-flex w-full sm:w-auto flex-wrap sm:flex-nowrap gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0b1416] border border-slate-200 dark:border-slate-800"
        >
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = section === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setSection(t.id)}
                className={`flex-1 sm:flex-initial min-h-[42px] px-4 rounded-lg text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#0f5257] text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-[#142328]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t.label}</span>
                {t.badge && (
                  <span
                    className={`text-[11px] px-1.5 py-0.5 rounded-full tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-[#eef7f8] dark:bg-[#153439] text-[#0f5257] dark:text-[#7fd4db]'
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Educational Content */}
      <div className="scroll-mt-24">
        {section === 'traps' && <TrapRadarView />}
        {section === 'bags' && <BagsView />}
        {section === 'rules' && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              القواعد الذهبية الخمس داخل قاعة قياس
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {GOLDEN_RULES.map((r) => (
                <article
                  key={r.num}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5 space-y-2.5"
                >
                  <div className="text-xs font-extrabold text-[#7a5e08] dark:text-[#f0d36e] tabular-nums">
                    القاعدة {r.num}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                    {r.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    <MathText text={r.body} />
                  </p>
                </article>
              ))}
            </div>
            <div className="rounded-2xl border border-[#e6cf85] dark:border-[#6e5a1d] bg-[#fcf8eb] dark:bg-[#1f1a0c] p-4 sm:p-5 text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
              <strong className="text-[#7a5e08] dark:text-[#f0d36e]">نصيحة تربوية:</strong> خصّص 15 دقيقة يومياً فقط لمراجعة قاعدة واحدة وتطبيقها على 5 أسئلة؛ الاستمرار الهادئ يصنع فارقاً أكبر من المذاكرة المكثفة ليلة الاختبار.
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
