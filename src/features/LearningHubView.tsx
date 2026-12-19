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

  const tabs: { id: LearnSection; label: string; sub: string; icon: typeof Radar }[] = [
    { id: 'traps', label: 'رادار الفخاخ ولايتنر', sub: leitnerCount > 0 ? `${leitnerCount} بطاقة للمراجعة` : 'علاج الأخطاء المتكررة', icon: Radar },
    { id: 'rules', label: 'القواعد الذهبية الخمس', sub: 'استراتيجيات الحل السريع', icon: BookOpen },
    { id: 'bags', label: 'الحقائب التدريبية', sub: '4 مجلدات وإرسال بالبريد', icon: FolderDown },
  ];

  return (
    <div className="space-y-6">
      {/* Pedagogical Header */}
      <section className="rounded-2xl bg-white dark:bg-[#101d21] border border-slate-200 dark:border-slate-800 p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-bold text-[#166970] dark:text-[#7fd4db]">
              الركن التعليمي والعلاجي · المرحلة الثانية من رحلة الإتقان
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              المحتوى التعليمي وكسر الفخاخ
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              بعد تشخيص مستواك، تدرّب بوعي على أكثر فخاخ التسرع شيوعاً، وراجع القواعد الذهبية، وحمّل الحقائب الرسمية قبل الانتقال لحلبة المسابقات.
            </p>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5 shrink-0">
            <Sparkles className="w-4 h-4 text-[#d4af37]" />
            <span>يدعم التكرار المتباعد 1 → 3 → 7 أيام</span>
          </div>
        </div>

        {/* Clean Segmented Pillar Switcher */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = section === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSection(t.id)}
                className={`min-h-[64px] px-4 py-3 rounded-xl border text-right flex items-center gap-3 transition-colors ${
                  active
                    ? 'bg-[#0f5257] border-[#0f5257] text-white'
                    : 'bg-slate-50 dark:bg-[#0b1416] border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-[#166970]'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                    active ? 'bg-white/15 text-[#f3e3a3]' : 'bg-[#eef7f8] dark:bg-[#153439] text-[#166970] dark:text-[#7fd4db]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">{t.label}</div>
                  <div className={`text-xs truncate ${active ? 'text-[#d4eaec]' : 'text-slate-500 dark:text-slate-400'}`}>
                    {t.sub}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Educational Content */}
      {section === 'traps' && <TrapRadarView />}
      {section === 'bags' && <BagsView />}
      {section === 'rules' && (
        <section className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {GOLDEN_RULES.map((r) => (
              <article
                key={r.num}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-6 space-y-3"
              >
                <div className="text-sm font-extrabold text-[#b58f1a] dark:text-[#e7c85c] tabular-nums">
                  القاعدة {r.num}
                </div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                  {r.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  <MathText text={r.body} />
                </p>
              </article>
            ))}
          </div>
          <div className="rounded-2xl border border-[#e6cf85] dark:border-[#6e5a1d] bg-[#fcf8eb] dark:bg-[#1f1a0c] p-5 text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
            <strong>نصيحة تربوية لطلاب ثانوية الأمير عبدالمجيد الأولى:</strong> خصّص 15 دقيقة يومياً فقط لمراجعة قاعدة واحدة وتطبيقها على 5 أسئلة من مسار «ورقي المفكر»؛ الاستمرار الهادئ يصنع فارقاً أكبر من المذاكرة المكثفة ليلة الاختبار.
          </div>
        </section>
      )}
    </div>
  );
}
