import { useState } from 'react';
import { Gauge, Swords, TimerReset, Trophy } from 'lucide-react';
import { SPEED_BANK } from '../data/speedBank';
import { DUEL_CARDS, PANIC_BANK } from '../data/duelCards';
import { SpeedView } from './SpeedView';
import { DuelView } from './DuelView';
import { PanicView } from './PanicView';

type ArenaMode = 'speed' | 'duel' | 'panic';

export function CompetitionsHubView({ initialMode = 'speed' }: { initialMode?: ArenaMode }) {
  const [mode, setMode] = useState<ArenaMode>(initialMode);

  const modes: { id: ArenaMode; title: string; meta: string; icon: typeof Gauge }[] = [
    {
      id: 'speed',
      title: 'تحدي الـ 60 ثانية',
      meta: `${SPEED_BANK.length} سؤالاً + مولّد لا نهائي`,
      icon: Gauge,
    },
    {
      id: 'duel',
      title: 'حلبة التحدي الثنائية',
      meta: `${DUEL_CARDS.length} بطاقة · ساعة شطرنج`,
      icon: Swords,
    },
    {
      id: 'panic',
      title: 'محاكي الدقائق الخمس',
      meta: `${PANIC_BANK.length} سؤالاً · إدارة الضغط`,
      icon: TimerReset,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-white dark:bg-[#101d21] border border-slate-200 dark:border-slate-800 p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-bold text-[#b58f1a] dark:text-[#e7c85c]">
              المسابقات والتحدي المباشر · المرحلة الثالثة من رحلة الإتقان
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              حلبة المسابقات وإدارة الوقت
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              اختبر سرعة بديهتك وهدوء أعصابك تحت الضغط الزمني الحقيقي، ونافس زملاءك على صدارة لوحة الشرف السحابية في المدرسة.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0f5257] dark:text-[#7fd4db] shrink-0">
            <Trophy className="w-4 h-4 text-[#d4af37]" />
            <span>لوحة صدارة حية على مستوى المدرسة</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {modes.map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`min-h-[64px] px-4 py-3 rounded-xl border text-right flex items-center gap-3 transition-colors ${
                  active
                    ? 'bg-[#d4af37] border-[#d4af37] text-[#0a383c]'
                    : 'bg-slate-50 dark:bg-[#0b1416] border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-[#d4af37]'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                    active ? 'bg-[#0a383c]/12 text-[#0a383c]' : 'bg-[#fcf8eb] dark:bg-[#231d0c] text-[#b58f1a] dark:text-[#e7c85c]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">{m.title}</div>
                  <div className={`text-xs truncate ${active ? 'text-[#0a383c]/80' : 'text-slate-500 dark:text-slate-400'}`}>
                    {m.meta}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {mode === 'speed' && <SpeedView />}
      {mode === 'duel' && <DuelView />}
      {mode === 'panic' && <PanicView />}
    </div>
  );
}
