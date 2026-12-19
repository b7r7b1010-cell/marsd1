import { describe, expect, it } from 'vitest';
import {
  calculateWeightedRatio,
  evaluateDiagnostic,
  parseQuestionsCsv,
  shuffleQuestionOptions,
} from '../logic';
import { BUILTIN_QUESTIONS, findTrapQuestions } from '../../data';
import type { QuestionItem } from '../../types';

describe('Fisher-Yates shuffle & lockOrder', () => {
  const lockedQ: QuestionItem = {
    id: 'test_cmp',
    track: 'mufakkir',
    category: 'quant',
    skill: 'المقارنة الكمية',
    difficulty: 'متوسط',
    prompt: 'قارن بين القيمتين',
    options: ['الأولى أكبر', 'الثانية أكبر', 'متساويتان', 'المعطيات غير كافية'],
    correct: 3,
    lockOrder: true,
    trap: 'فخ تجريبي',
    explanation: 'شرح',
  };

  const normalQ: QuestionItem = {
    ...lockedQ,
    id: 'test_norm',
    lockOrder: false,
    options: ['10', '20', '30', '40'],
    correct: 1,
  };

  it('preserves option order strictly when lockOrder is true', () => {
    const res = shuffleQuestionOptions(lockedQ, () => 0.1);
    expect(res.displayOptions).toEqual(lockedQ.options);
    expect(res.displayCorrect).toBe(3);
  });

  it('tracks the correct option index accurately after shuffling', () => {
    const res = shuffleQuestionOptions(normalQ, () => 0.25);
    expect(res.displayOptions[res.displayCorrect]).toBe('20');
  });
});

describe('Weighted Ratio Calculator', () => {
  it('returns — and warning when weights do not equal 100%', () => {
    const res = calculateWeightedRatio({
      schoolScore: 95,
      quduratScore: 85,
      tahsiliScore: 80,
      schoolWeight: 30,
      quduratWeight: 30,
      tahsiliWeight: 30,
    });
    expect(res.valid).toBe(false);
    expect(res.formatted).toBe('—');
    expect(res.ratio).toBeNull();
    expect(res.warning).toContain('90%');
  });

  it('computes exact Saudi 30/30/40 weighted ratio correctly', () => {
    const res = calculateWeightedRatio({
      schoolScore: 100,
      quduratScore: 80,
      tahsiliScore: 90,
      schoolWeight: 30,
      quduratWeight: 30,
      tahsiliWeight: 40,
    });
    expect(res.valid).toBe(true);
    expect(res.ratio).toBe(90);
    expect(res.formatted).toBe('90.00%');
  });
});

describe('Diagnostic evaluation & trap matching', () => {
  it('evaluates score percentage, traps hit, and dynamic 7-day plan', () => {
    const q1 = shuffleQuestionOptions(BUILTIN_QUESTIONS[0], () => 0.5);
    const q2 = shuffleQuestionOptions(BUILTIN_QUESTIONS[1], () => 0.5);
    const res = evaluateDiagnostic([q1, q2], {
      [q1.id]: q1.displayCorrect,
      [q2.id]: (q2.displayCorrect + 1) % 4,
    });
    expect(res.correctCount).toBe(1);
    expect(res.scorePercent).toBe(50);
    expect(res.trapsHit.length).toBe(1);
    expect(res.sevenDayPlan.length).toBe(7);
  });

  it('matches exact trap questions via findTrapQuestions', () => {
    const matches = findTrapQuestions(BUILTIN_QUESTIONS, 'إهمال الجذر السالب');
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].id).toBe('mf_01');
  });
});

describe('RFC-4180 PapaParse CSV import with Arabic commas & LaTeX', () => {
  it('parses quoted Arabic text containing commas and LaTeX formulas', () => {
    const csv = [
      'track,category,skill,difficulty,prompt,option_a,option_b,option_c,option_d,correct,trap,explanation',
      'tahsili,math,التفاضل,سهل,"إذا كانت $f(x) = 3x^2 + 5x$, فأوجد $f\'(x)$","$6x+5$","$3x+5$","$6x$","$5$",0,"نسيان ضرب الأس","مشتقة القوة، ثم الثابت"',
    ].join('\n');

    const { rows, errors } = parseQuestionsCsv(csv);
    expect(errors).toHaveLength(0);
    expect(rows).toHaveLength(1);
    expect(rows[0].prompt).toContain('$f(x) = 3x^2 + 5x$');
    expect(rows[0].options[0]).toBe('$6x+5$');
    expect(rows[0].correct).toBe(0);
  });
});
