import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Dices, Trophy, Flame, RotateCcw, Medal } from 'lucide-react';
import { SPEED_BANK, generateProceduralSpeedQuestion } from '../data/speedBank';
import { fetchLeaderboard, submitSpeedScoreCloud } from '../services/supabase';
import { useAppStore } from '../store/useAppStore';
import { GRADES } from '../utils/config';
import { generateRandomNickname, shuffleArray } from '../utils/logic';
import { playSfx, registerActiveTimer } from '../utils/runtime';
import { MathText } from '../components/MathText';
import { SelectField } from '../components/SelectField';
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
  const [streak, setStreak] = useState(0);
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
      pushToast('تم تسجيل نتيجتك في لوحة الشرف المباشرة!', 'success');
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
    setStreak(0);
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
      setStreak((c) => c + 1);
      setFlash('correct');
      playSfx('correct', muted);
    } else {
      setStreak(0);
      setFlash('wrong');
      playSfx('wrong', muted);
    }
    window.setTimeout(() => setFlash('none'), 350);

    if (cursor + 1 >= deck.length) {
      setDeck((d) => [...d, generateProceduralSpeedQuestion(d.length)]);
    }
    setCursor((c) => c + 1);
  };

  const podiumSlots = [
    { rank: 2, entry: leaderboard[1], height: 'h-20', tone: 'bg-slate-100 dark:bg-slate-800/80 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200' },
    { rank: 1, entry: leaderboard[0], height: 'h-28', tone: 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-600 text-amber-950 dark:text-amber-100' },
    { rank: 3, entry: leaderboard[2], height: 'h-16', tone: 'bg-orange-50/70 dark:bg-orange-950/30 border-orange-300 dark:border-orange-700 text-orange-950 dark:text-orange-100' },
  ];

  return (
    <div className="space-y-4 scroll-mt-24">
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
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          تحدي كسر الرقم القياسي (60 ثانية)
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
          أكثر من 80 سؤال سرعة متجدد مع احتساب سلاسل الإجابات المتتالية ولوحة شرف مباشرة للمدرسة.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Game Card */}
        <div
          className={`lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5 sm:p-6 transition-colors ${
            flash === 'correct' ? 'animate-flash-correct' : flash === 'wrong' ? 'animate-flash-wrong' : ''
          }`}
        >
          {!playing && !done && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    اللقب في لوحة الشرف
                  </span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      maxLength={40}
                      className="flex-1 min-h-[46px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#166970]"
                    />
                    <button
                      type="button"
                      onClick={() => setNickname(generateRandomNickname())}
                      className="min-h-[46px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:border-[#166970] font-bold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 text-slate-700 dark:text-slate-200"
                    >
                      <Dices className="w-4 h-4" />
                      عشوائي
                    </button>
                  </div>
                </label>

                <label className="space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    الصف الدراسي
                  </span>
                  <SelectField
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    aria-label="الصف الدراسي"
                  >
                    {GRADES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </SelectField>
                </label>
              </div>

              <button
                type="button"
                onClick={startGame}
                className="w-full min-h-[52px] rounded-xl bg-[#0f5257] hover:bg-[#0a383c] text-white font-bold text-base transition-colors"
              >
                انطلق الآن
              </button>
            </div>
          )}

          {playing && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div
                  className={`text-2xl font-extrabold tabular-nums ${
                    timeLeft <= 10
                      ? 'text-red-600 animate-panic-pulse'
                      : 'text-[#166970] dark:text-[#7fd4db]'
                  }`}
                >
                  <bdi dir="ltr">00:{String(timeLeft).padStart(2, '0')}</bdi>
                </div>
                <div className="flex items-center gap-4 text-sm font-bold tabular-nums">
                  {streak >= 2 && (
                    <span className="inline-flex items-center gap-1 text-[#7a5e08] dark:text-[#f0d36e]">
                      <Flame className="w-4 h-4" />
                      <bdi dir="ltr">×{streak}</bdi>
                    </span>
                  )}
                  <span>النقاط: {score}</span>
                </div>
              </div>

              <div className="text-center py-6 px-3 rounded-xl bg-slate-50 dark:bg-[#0b1416] border border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                  {currentQ.category}
                </div>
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
            <div className="text-center py-5 space-y-4">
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
                className="min-h-[48px] px-7 rounded-xl bg-[#0f5257] hover:bg-[#0a383c] text-white font-bold text-sm inline-flex items-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                جولة جديدة
              </button>
            </div>
          )}
        </div>

        {/* Podium & Live School Leaderboard */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#d4af37]" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                لوحة شرف المدرسة
              </h3>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">أفضل 10 أرقام</span>
          </div>

          {/* 1st / 2nd / 3rd Podium */}
          <div className="grid grid-cols-3 gap-2 items-end pt-2">
            {podiumSlots.map((slot) => (
              <div key={slot.rank} className="flex flex-col items-center gap-1.5 text-center min-w-0">
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate w-full">
                  {slot.entry ? slot.entry.nickname : 'بانتظار بطل'}
                </div>
                <div
                  className={`w-full ${slot.height} rounded-t-xl border flex flex-col items-center justify-center p-1.5 ${slot.tone}`}
                >
                  <Medal className="w-4 h-4 mb-0.5 shrink-0 opacity-80" />
                  <span className="text-xs font-extrabold tabular-nums">
                    المركز {slot.rank}
                  </span>
                  <span className="text-[11px] opacity-80 tabular-nums">
                    {slot.entry ? `${slot.entry.score} نقطة` : '—'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {leaderboard.length > 3 ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 pt-1">
              {leaderboard.slice(3).map((entry, idx) => (
                <div key={entry.id} className="py-2 flex items-center justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-md text-xs font-bold flex items-center justify-center shrink-0 tabular-nums bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {idx + 4}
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
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
              {leaderboard.length === 0
                ? 'سجّل أول نتيجة اليوم واحجز المركز الأول في المنصة!'
                : 'اكسب التحدي الآن لتنافس على المراكز المتقدمة.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
