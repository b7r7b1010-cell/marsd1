import { useEffect, useRef, useState } from 'react';
import { TimerReset, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import { PANIC_BANK } from '../data/duelCards';
import { formatTimeMMSS, shuffleArray, shuffleQuestionOptions } from '../utils/logic';
import { playSfx, registerActiveTimer } from '../utils/runtime';
import { useAppStore } from '../store/useAppStore';
import { MathText } from '../components/MathText';
import type { ShuffledQuestion } from '../types';

export function PanicView() {
  const muted = useAppStore((s) => s.muted);
  const awardBadge = useAppStore((s) => s.awardBadge);

  const [started, setStarted] = useState(false);
  const [done, setDone] = useState(false);
  const [timeLeft, setTimeLeft] = useState(299); // 04:59
  const [deck, setDeck] = useState<ShuffledQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);

  const timerRef = useRef<number | null>(null);
  const stop = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => () => stop(), []);

  const start = () => {
    stop();
    const prep = shuffleArray(PANIC_BANK).map((q) => shuffleQuestionOptions(q));
    setDeck(prep);
    setIdx(0);
    setScore(0);
    setPicked(null);
    setTimeLeft(299);
    setDone(false);
    setStarted(true);

    const unregister = registerActiveTimer(() => {
      stop();
      setStarted(false);
    });

    timerRef.current = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          unregister();
          stop();
          setStarted(false);
          setDone(true);
          return 0;
        }
        if (t <= 10) playSfx('tick', muted);
        return t - 1;
      });
    }, 1000);
  };

  const activeQ = deck[idx];
  const isFinalMinute = started && timeLeft <= 60;

  return (
    <div className="space-y-5 max-w-3xl mx-auto scroll-mt-24">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          محاكي الدقائق الخمس الأخيرة
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
          تدرّب على الهدوء واتخاذ القرار السريع تحت الضغط الحقيقي للوقت في قاعة قياس.
        </p>
      </div>

      {!started && !done && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-8 text-center space-y-5">
          <div className="text-6xl font-extrabold tabular-nums text-[#166970] dark:text-[#7fd4db]">04:59</div>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            أمامك 12 سؤالاً سريعاً وخمس دقائق إلا ثانية واحدة. في آخر 60 ثانية يتصاعد النبض البصري الأحمر لتدريبك على ضبط الأعصاب.
          </p>
          <button
            type="button"
            onClick={start}
            className="min-h-[54px] px-8 rounded-xl bg-[#0f5257] hover:bg-[#0a383c] text-white font-bold text-base inline-flex items-center gap-2"
          >
            <TimerReset className="w-5 h-5" />
            ابدأ المحاكاة الآن
          </button>
        </div>
      )}

      {started && activeQ && (
        <div className={`rounded-2xl border-2 p-6 space-y-5 transition-colors bg-white dark:bg-[#101d21] ${isFinalMinute ? 'border-red-600 bg-red-50/40 dark:bg-red-950/20' : 'border-slate-200 dark:border-slate-800'}`}>
          <div className="flex items-center justify-between gap-2">
            <div className={`text-3xl font-extrabold tabular-nums ${isFinalMinute ? 'text-red-600 animate-panic-pulse' : 'text-[#166970] dark:text-[#7fd4db]'}`}>
              {formatTimeMMSS(timeLeft)}
            </div>
            <div className="text-sm font-bold tabular-nums text-slate-600 dark:text-slate-300">
              سؤال {idx + 1} / {deck.length} · النقاط: {score}
            </div>
          </div>

          <div className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white whitespace-pre-line">
            <MathText text={activeQ.prompt} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activeQ.displayOptions.map((opt, oi) => {
              const answered = picked !== null;
              const right = oi === activeQ.displayCorrect;
              return (
                <button
                  key={oi}
                  type="button"
                  disabled={answered}
                  onClick={() => {
                    setPicked(oi);
                    playSfx(right ? 'correct' : 'wrong', muted);
                    if (right) setScore((s) => s + 1);
                    window.setTimeout(() => {
                      if (idx + 1 < deck.length) {
                        setIdx((c) => c + 1);
                        setPicked(null);
                      } else {
                        stop();
                        setStarted(false);
                        setDone(true);
                        awardBadge('calm_nerves');
                        playSfx('win', muted);
                      }
                    }, 650);
                  }}
                  className={`min-h-[54px] p-3.5 rounded-xl border text-right flex items-center justify-between font-bold ${
                    answered && right
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40'
                      : answered && picked === oi && !right
                        ? 'border-red-600 bg-red-50 dark:bg-red-950/40'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] hover:border-[#166970]'
                  }`}
                >
                  <MathText text={opt} />
                  {answered && right && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
                  {answered && picked === oi && !right && <XCircle className="w-5 h-5 text-red-600" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {done && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-8 text-center space-y-4">
          <div className="text-3xl font-extrabold text-[#166970] dark:text-[#7fd4db] tabular-nums">
            أتممت المحاكاة: {score} / {deck.length}
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 tabular-nums">
            الوقت المتبقي: {formatTimeMMSS(timeLeft)}
          </p>
          <button
            type="button"
            onClick={start}
            className="min-h-[48px] px-6 rounded-xl bg-[#0f5257] hover:bg-[#0a383c] text-white font-bold text-sm inline-flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            أعد المحاكاة
          </button>
        </div>
      )}
    </div>
  );
}
