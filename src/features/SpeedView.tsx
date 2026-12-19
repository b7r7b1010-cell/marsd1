import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Dices, Trophy, Flame, RotateCcw } from 'lucide-react';
import { SPEED_BANK, generateProceduralSpeedQuestion } from '../data/speedBank';
import { fetchLeaderboard, submitSpeedScoreCloud } from '../services/supabase';
import { useAppStore } from '../store/useAppStore';
import { GRADES } from '../utils/config';
import { generateRandomNickname, shuffleArray } from '../utils/logic';
import { playSfx, registerActiveTimer } from '../utils/runtime';
import { MathText } from '../components/MathText';
import type { SpeedQuestion } from '../types';

export function SpeedView() {
  const student = useAppStore((s) => s.student);
  const muted = useAppStore((s) => s.muted);
  const demoMode = useAppStore((s) => s.demoMode);
  const enqueueRetry = useAppStore((s) => s.enqueueRetry);
  const pushToast = useAppStore((s) => s.pushToast);
  const qc = useQueryClient();

  const [nickname, setNickname] = useState(student.name || generateRandomNickname());
  const [grade, setGrade] = useState(student.grade);
  const [playing, setPlaying] = useState(false);
  const [done, setDone] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [combo, setCombo] = useState(0);
  const [flash, setFlash] = useState<'none' | 'correct' | 'wrong'>('none');
  const [deck, setDeck] = useState<SpeedQuestion[]>([]);
  const [cursor, setCursor] = useState(0);
  const [confetti, setConfetti] = useState(false);

  const scoreRef = useRef(0);
  const answeredRef = useRef(0);
  const intervalRef = useRef<number | null>(null);

  const { data: leaderboard = [] } = useQuery({
    queryKey: ['speed-leaderboard'],
    queryFn: fetchLeaderboard,
    staleTime: 20_000,
  });

  const stopTimer = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopTimer();
  }, []);

  const endGame = async () => {
    stopTimer();
    setPlaying(false);
    setDone(true);
    const finalScore = scoreRef.current;
    const totalAns = Math.max(1, answeredRef.current);
    const avgSec = Math.max(0.8, Math.min(60, Number((60 / totalAns).toFixed(2))));

    if (finalScore >= 8) {
      setConfetti(true);
      playSfx('win', muted);
      window.setTimeout(() => setConfetti(false), 2600);
    }

    const ok = await submitSpeedScoreCloud({
      nickname: nickname.trim() || generateRandomNickname(),
      grade,
      score: Math.min(60, finalScore),
      avgSec,
      isDemo: demoMode,
    });
    if (ok) {
      qc.invalidateQueries({ queryKey: ['speed-leaderboard'] });
      pushToast('تم تسجيل نتيجتك في لوحة الصدارة السحابية!', 'success');
    } else {
      enqueueRetry({
        type: 'speed',
        payload: { nickname, grade, score: Math.min(60, finalScore), avgSec, isDemo: demoMode },
      });
    }
  };

  const startGame = () => {
    stopTimer();
    const shuffled = shuffleArray(SPEED_BANK);
    setDeck(shuffled);
    setCursor(0);
    setScore(0);
    setAnswered(0);
    setCombo(0);
    scoreRef.current = 0;
    answeredRef.current = 0;
    setTimeLeft(60);
    setDone(false);
    setPlaying(true);

    const unregister = registerActiveTimer(() => {
      stopTimer();
      setPlaying(false);
    });

    intervalRef.current = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          unregister();
          void endGame();
          return 0;
        }
        if (prev <= 6) playSfx('tick', muted);
        return prev - 1;
      });
    }, 1000);
  };

  const currentQ = deck[cursor] || generateProceduralSpeedQuestion(cursor);

  const handleAnswer = (idx: number) => {
    if (!playing) return;
    const isRight = idx === currentQ.correct;
    answeredRef.current += 1;
    setAnswered(answeredRef.current);

    if (isRight) {
      scoreRef.current += 1;
      setScore(scoreRef.current);
      setCombo((c) => c + 1);
      setFlash('correct');
      playSfx('correct', muted);
    } else {
      setCombo(0);
      setFlash('wrong');
      playSfx('wrong', muted);
    }
    window.setTimeout(() => setFlash('none'), 350);

    if (cursor + 1 >= deck.length) {
      setDeck((d) => [...d, generateProceduralSpeedQuestion(d.length)]);
    }
    setCursor((c) => c + 1);
  };

  return (
    <div className="space-y-6">
      {confetti && (
        <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
          {Array.from({ length: 28 }).map((_, i) => (
            <span
              key={i}
              className="absolute w-3 h-3 rounded-sm animate-bounce"
              style={{
                left: `${(i * 3.7) % 100}%`,
                top: `${(i * 11) % 60}%`,
                backgroundColor: i % 3 === 0 ? '#d4af37' : i % 3 === 1 ? '#166970' : '#10b981',
                animationDuration: `${0.7 + (i % 4) * 0.2}s`,
              }}
            />
          ))}
        </div>
      )}

      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          تحدي كسر الرقم القياسي (60 ثانية)
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          80+ سؤال سرعة مع مولد مسائل لا نهائي وسلسلة Combo ولوحة صدارة سحابية حية.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div
          className={`lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-6 transition-colors ${
            flash === 'correct' ? 'animate-flash-correct' : flash === 'wrong' ? 'animate-flash-wrong' : ''
          }`}
        >
          {!playing && !done && (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-900 dark:text-white block">
                  اللقب في لوحة الصدارة
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    maxLength={40}
                    className="flex-1 min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setNickname(generateRandomNickname())}
                    className="min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 font-bold text-xs inline-flex items-center gap-1.5"
                  >
                    <Dices className="w-4 h-4" />
                    عشوائي
                  </button>
                </div>
              </div>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                aria-label="الصف"
                className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] text-sm"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={startGame}
                className="w-full min-h-[54px] rounded-xl bg-[#d4af37] hover:bg-[#c19d2b] text-[#0a383c] font-bold text-base"
              >
                ابدأ التحدي (60 ثانية)
              </button>
            </div>
          )}

          {playing && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div className={`text-2xl font-extrabold tabular-nums ${timeLeft <= 10 ? 'text-red-600 animate-panic-pulse' : 'text-[#166970] dark:text-[#7fd4db]'}`}>
                  00:{String(timeLeft).padStart(2, '0')}
                </div>
                <div className="flex items-center gap-4 text-sm font-bold tabular-nums">
                  {combo >= 2 && (
                    <span className="inline-flex items-center gap-1 text-[#b58f1a] dark:text-[#e7c85c]">
                      <Flame className="w-4 h-4" />
                      ×{combo}
                    </span>
                  )}
                  <span>النقاط: {score}</span>
                </div>
              </div>

              <div className="text-center py-6 px-3 rounded-xl bg-slate-50 dark:bg-[#0b1416] border border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">{currentQ.category}</div>
                <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                  <MathText text={currentQ.prompt} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {currentQ.options.map((opt, idx) => (
                  <button
                    key={`${currentQ.id}_${idx}`}
                    type="button"
                    onClick={() => handleAnswer(idx)}
                    className="min-h-[60px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0c1619] hover:border-[#166970] hover:bg-[#eef7f8] dark:hover:bg-[#153439] text-lg font-bold transition-colors"
                  >
                    <MathText text={opt} />
                  </button>
                ))}
              </div>
            </div>
          )}

          {done && (
            <div className="text-center py-6 space-y-4">
              <Trophy className="w-12 h-12 mx-auto text-[#d4af37]" />
              <div className="text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                {score} إجابة صحيحة
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 tabular-nums">
                من أصل {answered} محاولة · متوسط الزمن: {(60 / Math.max(1, answered)).toFixed(1)} ثانية للسؤال
              </p>
              <button
                type="button"
                onClick={startGame}
                className="min-h-[50px] px-7 rounded-xl bg-[#166970] text-white font-bold text-sm inline-flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                جولة جديدة
              </button>
            </div>
          )}
        </div>

        {/* Live Cloud Top-10 Leaderboard */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5">
          <div className="flex items-center gap-2 mb-4">
            <Trophy className="w-5 h-5 text-[#d4af37]" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">أفضل 10 أرقام قياسية</h2>
          </div>
          {leaderboard.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-8">
              كن أول من يسجل رقماً قياسياً اليوم!
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {leaderboard.map((entry, idx) => (
                <div key={entry.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-6 h-6 rounded-md text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${idx < 3 ? 'bg-[#fcf8eb] text-[#8a6d14] dark:bg-[#2a230d] dark:text-[#e7c85c]' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-white truncate">{entry.nickname}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{entry.grade}</div>
                    </div>
                  </div>
                  <div className="text-left shrink-0 tabular-nums">
                    <div className="font-extrabold text-[#166970] dark:text-[#7fd4db]">{entry.score} نقطة</div>
                    <div className="text-[11px] text-slate-500">{Number(entry.avg_sec).toFixed(1)} ث/س</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
