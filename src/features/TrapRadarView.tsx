import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Radar, RotateCcw, CheckCircle2, XCircle, Layers, AlertTriangle } from 'lucide-react';
import { BUILTIN_QUESTIONS, findTrapQuestions } from '../data';
import { fetchTopTraps } from '../services/supabase';
import { useAppStore } from '../store/useAppStore';
import { shuffleQuestionOptions } from '../utils/logic';
import { playSfx } from '../utils/runtime';
import { MathText } from '../components/MathText';
import { GeometrySvg } from '../components/GeometrySvg';
import type { ShuffledQuestion } from '../types';

function inferSkillTag(trapName: string): { label: string; className: string } {
  const name = trapName.toLowerCase();
  if (/سرع|زمن|تناسب|عمر|زيادة|تخفيض|جذر/.test(name)) {
    return { label: 'كمي', className: 'bg-[#eef7f8] text-[#0f5257] dark:bg-[#153439] dark:text-[#7fd4db]' };
  }
  if (/قطر|مساحة|محيط|زاو|دائر|مثلث|هندس/.test(name)) {
    return { label: 'هندسة', className: 'bg-sky-50 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300' };
  }
  if (/تناظر|سياق|لفظ|جمل|مقروء/.test(name)) {
    return { label: 'لفظي', className: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300' };
  }
  if (/ph|كيم|فيز|أحياء|اشتق|تفاضل|طرح من 7/.test(name)) {
    return { label: 'تحصيلي', className: 'bg-violet-50 text-violet-800 dark:bg-violet-950/50 dark:text-violet-300' };
  }
  return { label: 'مهارة قياس', className: 'bg-[#fcf8eb] text-[#7a5e08] dark:bg-[#231d0c] dark:text-[#f0d36e]' };
}

export function TrapRadarView() {
  const trapFocus = useAppStore((s) => s.trapFocus);
  const muted = useAppStore((s) => s.muted);
  const leitnerDeck = useAppStore((s) => s.leitnerDeck);
  const gradeLeitnerCard = useAppStore((s) => s.gradeLeitnerCard);
  const incrementTrapsBroken = useAppStore((s) => s.incrementTrapsBroken);
  const pushToast = useAppStore((s) => s.pushToast);

  const [drill, setDrill] = useState<ShuffledQuestion[] | null>(null);
  const [drillTrap, setDrillTrap] = useState<string>('');
  const [drillIdx, setDrillIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [tab, setTab] = useState<'radar' | 'leitner'>('radar');

  const { data: traps = [] } = useQuery({
    queryKey: ['top-traps'],
    queryFn: fetchTopTraps,
    staleTime: 60_000,
  });

  const openTrapDrill = (trapName: string) => {
    const matched = findTrapQuestions(BUILTIN_QUESTIONS, trapName);
    if (matched.length === 0) {
      pushToast(`لم يُعثر على تمرين مطابق تماماً لفخ «${trapName}».`, 'warning');
      return;
    }
    setDrill(matched.map((q) => shuffleQuestionOptions(q)));
    setDrillTrap(trapName);
    setDrillIdx(0);
    setPicked(null);
  };

  useEffect(() => {
    if (trapFocus) {
      openTrapDrill(trapFocus);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trapFocus]);

  const fallbackTraps = [
    { trap_name: 'إهمال الجذر السالب', hit_count: 0 },
    { trap_name: 'اعتقاد أن الزيادة والتخفيض يلغي كل منهما الآخر', hit_count: 0 },
    { trap_name: 'الخلط بين القطر ونصف القطر', hit_count: 0 },
    { trap_name: 'استخدام المتوسط الحسابي للسرعات', hit_count: 0 },
    { trap_name: 'نسيان ضرب أنصاف الأقطار في 2', hit_count: 0 },
    { trap_name: 'تغيير عمر شخص واحد فقط ونسيان الآخر', hit_count: 0 },
    { trap_name: 'استخدام التناسب الطردي بدل العكسي', hit_count: 0 },
    { trap_name: 'الطرح من 7 بدل 14', hit_count: 0 },
  ];

  const displayTraps = traps.length > 0 ? traps : fallbackTraps;
  const activeQ = drill ? drill[drillIdx] : null;

  return (
    <div className="space-y-5 scroll-mt-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            رادار فخاخ التسرع وصندوق المراجعة
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
            تدرّب مباشرة على الفخاخ المتكررة في قياس أو راجع بطاقات أخطائك السابقة.
          </p>
        </div>
        <div className="inline-flex gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-[#101d21] border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setTab('radar')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
              tab === 'radar'
                ? 'bg-[#166970] text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            رادار الفخاخ
          </button>
          <button
            type="button"
            onClick={() => setTab('leitner')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs sm:text-sm font-bold transition-colors tabular-nums ${
              tab === 'leitner'
                ? 'bg-[#166970] text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            صندوق المراجعة ({leitnerDeck.length})
          </button>
        </div>
      </div>

      {/* Active Drill Card */}
      {activeQ && (
        <div className="rounded-2xl border-2 border-[#166970] bg-white dark:bg-[#101d21] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-bold text-[#7a5e08] dark:text-[#f0d36e] inline-flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                تمرين كسر فخ: {drillTrap} (<span className="tabular-nums">{drillIdx + 1}/{drill!.length}</span>)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDrill(null)}
              className="text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white"
            >
              إغلاق التمرين
            </button>
          </div>
          <div className="text-lg font-bold text-slate-900 dark:text-white whitespace-pre-line">
            <MathText text={activeQ.prompt} />
          </div>
          {activeQ.diagramId && <GeometrySvg diagramId={activeQ.diagramId} />}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activeQ.displayOptions.map((opt, idx) => {
              const done = picked !== null;
              const right = idx === activeQ.displayCorrect;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={done}
                  onClick={() => {
                    setPicked(idx);
                    playSfx(right ? 'correct' : 'wrong', muted);
                    if (right) incrementTrapsBroken();
                  }}
                  className={`min-h-[52px] p-3.5 rounded-xl border text-right flex items-center justify-between gap-2 font-medium transition-colors ${
                    done && right
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40'
                      : done && picked === idx && !right
                        ? 'border-red-600 bg-red-50 dark:bg-red-950/40'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1416] hover:border-[#166970]'
                  }`}
                >
                  <MathText text={opt} />
                  {done && right && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
                  {done && picked === idx && !right && <XCircle className="w-5 h-5 text-red-600 shrink-0" />}
                </button>
              );
            })}
          </div>
          {picked !== null && (
            <div className="rounded-xl bg-slate-50 dark:bg-[#0b1416] p-4 text-sm space-y-2">
              <MathText text={activeQ.explanation} />
              {drillIdx < drill!.length - 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setDrillIdx((i) => i + 1);
                    setPicked(null);
                  }}
                  className="mt-2 min-h-[44px] px-4 rounded-lg bg-[#166970] text-white font-bold text-xs block"
                >
                  التمرين التالي
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'radar' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {displayTraps.map((t, idx) => {
            const skill = inferSkillTag(t.trap_name);
            return (
              <div
                key={t.trap_name}
                className="rounded-xl border border-slate-200 dark:border-slate-800 border-r-4 border-r-[#d4af37] bg-white dark:bg-[#101d21] p-4 flex items-center justify-between gap-3 transition-colors hover:border-[#166970]"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                      المركز {idx + 1}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${skill.className}`}>
                      {skill.label}
                    </span>
                    {t.hit_count > 0 ? (
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                        {t.hit_count} حالة مسجّلة
                      </span>
                    ) : (
                      <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                        فخ متكرر في قياس
                      </span>
                    )}
                  </div>
                  <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                    {t.trap_name}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openTrapDrill(t.trap_name)}
                  className="min-h-[42px] px-3.5 rounded-xl bg-[#eef7f8] dark:bg-[#153439] text-[#0f5257] dark:text-[#7fd4db] hover:bg-[#166970] hover:text-white font-bold text-xs inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors"
                >
                  <Radar className="w-4 h-4" />
                  كسر الفخ
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {leitnerDeck.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-10 text-center text-slate-500 dark:text-slate-400">
              <Layers className="w-10 h-10 mx-auto mb-3 opacity-50" />
              <div className="font-bold text-slate-900 dark:text-white">صندوق المراجعة فارغ حالياً</div>
              <p className="text-sm mt-1">
                أي سؤال تخطئ فيه في الاختبار التشخيصي سيُضاف هنا تلقائياً لمراجعته بعد 1 ← 3 ← 7 أيام.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {leitnerDeck.map((card) => (
                <div
                  key={card.questionId}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101d21] p-5 space-y-3"
                >
                  <div className="text-xs text-[#166970] dark:text-[#7fd4db] font-bold">
                    المجموعة {card.box} ({card.box === 1 ? 'يوم واحد' : card.box === 2 ? '3 أيام' : '7 أيام'}) · {card.skill}
                  </div>
                  <div className="font-bold text-sm text-slate-900 dark:text-white">
                    <MathText text={card.prompt} />
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">الفخ: {card.trap}</div>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => gradeLeitnerCard(card.questionId, true)}
                      className="flex-1 min-h-[42px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      أتقنته (ترقية)
                    </button>
                    <button
                      type="button"
                      onClick={() => gradeLeitnerCard(card.questionId, false)}
                      className="flex-1 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-600 text-xs font-bold inline-flex items-center justify-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      أحتاج مراجعة
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
