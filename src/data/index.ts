import { MUFAKKIR_BANK } from './mufakkirBank';
import { QUDURAT_BANK } from './quduratBank';
import { TAHSILI_BANK } from './tahsiliBank';
import type { QuestionItem, TrackId } from '../types';

export const BUILTIN_QUESTIONS: QuestionItem[] = [
  ...MUFAKKIR_BANK,
  ...QUDURAT_BANK,
  ...TAHSILI_BANK,
];

export function filterQuestionsByTrack(
  allQuestions: QuestionItem[],
  track: TrackId
): QuestionItem[] {
  if (track === 'all') return allQuestions;
  return allQuestions.filter((q) => q.track === track);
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
