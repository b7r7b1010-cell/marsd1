import { MUFAKKIR_BANK } from './mufakkirBank';
import { QUDURAT_BANK } from './quduratBank';
import { TAHSILI_BANK } from './tahsiliBank';
import { shuffleArray } from '../utils/logic';
import type { QuestionItem, TrackId } from '../types';

export const BUILTIN_QUESTIONS: QuestionItem[] = [
  ...MUFAKKIR_BANK,
  ...QUDURAT_BANK,
  ...TAHSILI_BANK,
];

const TAHSILI_CATEGORIES = new Set(['math', 'physics', 'chemistry', 'biology']);

export function isTahsiliQuestion(q: QuestionItem): boolean {
  return q.track === 'tahsili' || TAHSILI_CATEGORIES.has(q.category);
}

export function isQuantQuestion(q: QuestionItem): boolean {
  return !isTahsiliQuestion(q) && q.category === 'quant';
}

export function isVerbalQuestion(q: QuestionItem): boolean {
  return !isTahsiliQuestion(q) && q.category === 'verbal';
}

export function isQuduratQuestion(q: QuestionItem): boolean {
  return isQuantQuestion(q) || isVerbalQuestion(q);
}

export interface TrackCounts {
  quant: number;
  verbal: number;
  qudurat: number;
  tahsili: number;
  all: number;
}

/**
 * Dynamically computes actual counts from the merged question pool
 * (quant + verbal = qudurat, qudurat + tahsili = all).
 */
export function getTrackCounts(allQuestions: QuestionItem[]): TrackCounts {
  const quant = allQuestions.filter(isQuantQuestion).length;
  const verbal = allQuestions.filter(isVerbalQuestion).length;
  const tahsili = allQuestions.filter(isTahsiliQuestion).length;
  const qudurat = quant + verbal;
  return {
    quant,
    verbal,
    qudurat,
    tahsili,
    all: qudurat + tahsili,
  };
}

export function filterQuestionsByTrack(
  allQuestions: QuestionItem[],
  track: TrackId
): QuestionItem[] {
  if (track === 'all') return allQuestions;
  if (track === 'quant') return allQuestions.filter(isQuantQuestion);
  if (track === 'verbal') return allQuestions.filter(isVerbalQuestion);
  if (track === 'qudurat') return allQuestions.filter(isQuduratQuestion);
  return allQuestions.filter(isTahsiliQuestion);
}

/**
 * Draws a pedagogically balanced diagnostic quiz:
 * - qudurat: 50% quant / 50% verbal
 * - quant: 100% quant
 * - verbal: 100% verbal
 * - tahsili: 100% tahsili
 * - all: balanced mix of quant + verbal + tahsili
 */
export function selectBalancedQuizQuestions(
  allQuestions: QuestionItem[],
  track: TrackId,
  count: number,
  rng: () => number = Math.random
): QuestionItem[] {
  const target = Math.max(1, count);

  if (track === 'quant' || track === 'verbal' || track === 'tahsili') {
    const pool = filterQuestionsByTrack(allQuestions, track);
    return shuffleArray(pool, rng).slice(0, Math.min(target, pool.length));
  }

  const quantPool = shuffleArray(allQuestions.filter(isQuantQuestion), rng);
  const verbalPool = shuffleArray(allQuestions.filter(isVerbalQuestion), rng);

  if (track === 'qudurat') {
    const quantTarget = Math.ceil(target / 2);
    const verbalTarget = Math.floor(target / 2);
    const pickedQuant = quantPool.slice(0, quantTarget);
    const pickedVerbal = verbalPool.slice(0, verbalTarget);
    const selected = [...pickedQuant, ...pickedVerbal];

    if (selected.length < target) {
      const used = new Set(selected.map((q) => q.id));
      const leftover = shuffleArray(
        [...quantPool, ...verbalPool].filter((q) => !used.has(q.id)),
        rng
      );
      selected.push(...leftover.slice(0, target - selected.length));
    }
    return shuffleArray(selected, rng).slice(0, Math.min(target, quantPool.length + verbalPool.length));
  }

  // track === 'all': balanced mix of quant + verbal + tahsili
  const tahsiliPool = shuffleArray(allQuestions.filter(isTahsiliQuestion), rng);
  const base = Math.floor(target / 3);
  const rem = target % 3;
  const qQuota = base + (rem >= 1 ? 1 : 0);
  const tQuota = base + (rem >= 2 ? 1 : 0);
  const vQuota = base;

  const selected = [
    ...quantPool.slice(0, qQuota),
    ...verbalPool.slice(0, vQuota),
    ...tahsiliPool.slice(0, tQuota),
  ];

  if (selected.length < target) {
    const used = new Set(selected.map((q) => q.id));
    const leftover = shuffleArray(
      [...quantPool, ...verbalPool, ...tahsiliPool].filter((q) => !used.has(q.id)),
      rng
    );
    selected.push(...leftover.slice(0, target - selected.length));
  }

  return shuffleArray(selected, rng).slice(0, Math.min(target, allQuestions.length));
}

export function findTrapQuestions(
  allQuestions: QuestionItem[],
  trapName: string
): QuestionItem[] {
  const normalized = trapName.trim().toLowerCase();
  const exact = allQuestions.filter((q) => q.trap.trim().toLowerCase() === normalized);
  if (exact.length > 0) return exact;
  const partial = allQuestions.filter(
    (q) =>
      q.trap.toLowerCase().includes(normalized) ||
      normalized.includes(q.trap.toLowerCase()) ||
      q.skill.toLowerCase().includes(normalized)
  );
  return partial;
}
