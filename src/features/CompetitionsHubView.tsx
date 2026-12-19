import { useState } from 'react';
import { Gauge, Swords, TimerReset, Trophy } from 'lucide-react';
import { SpeedView } from './SpeedView';
import { DuelView } from './DuelView';
import { PanicView } from './PanicView';

type ArenaMode = 'speed' | 'duel' | 'panic';

export function CompetitionsHubView({ initialMode = 'speed' }: { initialMode?: ArenaMode }) {
  const [mode, setMode] = useState<ArenaMode>(initialMode);

  const modes: { id: ArenaMode; title: string; icon: typeof Gauge }[] = [
    { id: 'speed', title: 'تحدي 60 ثانية', icon: Gauge },
    { id: 'duel', title: 'حلبة التحدي الثنائية', icon: Swords },
    { id: 'panic', title: 'محاكي الدقائق الخمس', icon: TimerReset },
  ];

  return (
    <div className="space-y-5 scroll-mt-24">
      {/* Compact Header + Sleek Segmented Tabs */}
      <section className="rounded-2xl bg-white dark:bg-[#101d21] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-bold text-[#7a5e08] dark:text-[#f0d36e]">
              المسابقات والتحدي المباشر · المرحلة الثالثة
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              حلبة المسابقات وإدارة الوقت
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              اختبر سرعة بديهتك وثباتك تحت الضغط الزمني، ونافس زملاءك على صدارة لوحة الشرف في المدرسة.
            </p>
          </div>
          <span className="self-start shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold bg-[#fcf8eb] dark:bg-[#231d0c] border border-[#e6cf85] dark:border-[#6e5a1d] text-[#7a5e08] dark:text-[#f0d36e]">
            <Trophy className="w-3.5 h-3.5" />
            <span>لوحة شرف مباشرة للمدرسة</span>
          </span>
        </div>

        {/* Sleek ~48px Segmented Tabs (unified Petrol active state) */}
        <div
          role="tablist"
          aria-label="أنماط المسابقات"
          className="inline-flex w-full sm:w-auto flex-wrap sm:flex-nowrap gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0b1416] border border-slate-200 dark:border-slate-800"
        >
          {modes.map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setMode(m.id)}
                className={`flex-1 sm:flex-initial min-h-[42px] px-4 rounded-lg text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#0f5257] text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-[#142328]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{m.title}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="scroll-mt-24">
        {mode === 'speed' && <SpeedView />}
        {mode === 'duel' && <DuelView />}
        {mode === 'panic' && <PanicView />}
      </div>
    </div>
  );
}
