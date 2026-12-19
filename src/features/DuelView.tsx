import { useEffect, useRef, useState } from 'react';
import { Swords, Eye, EyeOff, RotateCcw, Plus, Pause, Shuffle } from 'lucide-react';
import { DUEL_CARDS } from '../data/duelCards';
import { formatTimeMMSS } from '../utils/logic';
import { playSfx, registerActiveTimer } from '../utils/runtime';
import { useAppStore } from '../store/useAppStore';
import { MathText } from '../components/MathText';

export function DuelView() {
  const muted = useAppStore((s) => s.muted);
  const [p1Time, setP1Time] = useState(90);
  const [p2Time, setP2Time] = useState(90);
  const [p1Score, setP1Score] = useState(0);
  const [p2Score, setP2Score] = useState(0);
  const [active, setActive] = useState<0 | 1 | 2>(0); // 0 paused
  const [cardIdx, setCardIdx] = useState(0);
  const [showAns, setShowAns] = useState(false);

  const timerRef = useRef<number | null>(null);

  const clearClock = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    clearClock();
    if (active === 0) return;

    const unregister = registerActiveTimer(() => {
      clearClock();
      setActive(0);
    });

    timerRef.current = window.setInterval(() => {
      if (active === 1) {
        setP1Time((t) => {
          if (t <= 1) {
            setActive(0);
            playSfx('win', muted);
            return 0;
          }
          return t - 1;
        });
      } else {
        setP2Time((t) => {
          if (t <= 1) {
            setActive(0);
            playSfx('win', muted);
            return 0;
          }
          return t - 1;
        });
      }
    }, 1000);

    return () => {
      unregister();
      clearClock();
    };
  }, [active, muted]);

  const drawNext = () => {
    setCardIdx((i) => (i + 1) % DUEL_CARDS.length);
    setShowAns(false);
  };

  const resetAll = () => {
    clearClock();
    setActive(0);
    setP1Time(90);
    setP2Time(90);
    setP1Score(0);
    setP2Score(0);
    setShowAns(false);
  };

  const card = DUEL_CARDS[cardIdx];

  return (
    <div className="space-y-5 scroll-mt-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            حلبة التحدي الثنائية (ساعة الشطرنج)
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
            منافسة مباشرة بين طالبين · دقيقة ونصف لكل لاعب · 22 بطاقة من القدرات والتحصيلي.
          </p>
        </div>
        <button
          type="button"
          onClick={resetAll}
          className="min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-bold inline-flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          إعادة الحلبة
        </button>
      </div>

      {/* Dual Clocks */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          { id: 1 as const, label: 'اللاعب الأول', time: p1Time, score: p1Score, add: () => { setP1Score((s) => s + 1); playSfx('correct', muted); } },
          { id: 2 as const, label: 'اللاعب الثاني', time: p2Time, score: p2Score, add: () => { setP2Score((s) => s + 1); playSfx('correct', muted); } },
        ].map((p) => {
          const isTurn = active === p.id;
          return (
            <div
              key={p.id}
              className={`rounded-2xl border-2 p-6 text-center space-y-4 transition-colors ${
                isTurn
                  ? 'border-[#d4af37] bg-[#fcf8eb] dark:bg-[#231d0c]'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21]'
              }`}
            >
              <div className="text-sm font-bold text-slate-600 dark:text-slate-300">{p.label}</div>
              <div className={`text-5xl font-extrabold tabular-nums ${p.time <= 15 && isTurn ? 'text-red-600 animate-panic-pulse' : 'text-[#166970] dark:text-[#7fd4db]'}`}>
                {formatTimeMMSS(p.time)}
              </div>
              <div className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                النقاط: {p.score}
              </div>
              <div className="flex gap-2 justify-center">
                <button
                  type="button"
                  onClick={() => setActive(isTurn ? (p.id === 1 ? 2 : 1) : p.id)}
                  className="flex-1 min-h-[48px] rounded-xl bg-[#0f5257] hover:bg-[#0a383c] text-white font-bold text-sm"
                >
                  {isTurn ? 'تم — حوّل الدور' : 'ابدأ دوره'}
                </button>
                <button
                  type="button"
                  onClick={p.add}
                  className="min-h-[48px] px-4 rounded-xl bg-[#d4af37] text-[#0a383c] font-bold text-sm inline-flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  نقطة
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Challenge Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#166970] dark:text-[#7fd4db]">
            <Swords className="w-4 h-4" />
            <span>
              بطاقة {cardIdx + 1} / {DUEL_CARDS.length} · {card.track === 'المفكر' ? 'القدرات' : card.track} · {card.difficulty}
            </span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActive(0)}
              className="min-h-[42px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1"
            >
              <Pause className="w-4 h-4" />
              إيقاف الساعة
            </button>
            <button
              type="button"
              onClick={drawNext}
              className="min-h-[42px] px-4 rounded-lg bg-[#166970] text-white text-xs font-bold inline-flex items-center gap-1"
            >
              <Shuffle className="w-4 h-4" />
              اسحب بطاقة
            </button>
          </div>
        </div>

        <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-relaxed py-4">
          <MathText text={card.prompt} />
        </div>

        <button
          type="button"
          onClick={() => setShowAns((v) => !v)}
          className="min-h-[48px] px-5 rounded-xl border border-[#d4af37] text-[#7a5e08] dark:text-[#f0d36e] font-bold text-sm inline-flex items-center gap-2"
        >
          {showAns ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          {showAns ? 'إخفاء الحل' : 'إظهار الحل والاختصار'}
        </button>

        {showAns && (
          <div className="rounded-xl bg-[#eef7f8] dark:bg-[#132c30] p-4 space-y-1.5 text-sm">
            <div className="font-extrabold text-[#0f5257] dark:text-[#7fd4db]">
              الإجابة: <MathText text={card.answer} />
            </div>
            <div className="text-slate-700 dark:text-slate-200">
              الاختصار: <MathText text={card.shortcut} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
