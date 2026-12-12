import type { Question, RenderedExamGroup, RenderedQuestionItem, ShuffleMode } from './types';
import { getQuestionAnswerLabel, OPTION_LETTERS } from './scoring';

/**
 * Deterministic 32-bit PRNG (Mulberry32).
 * Produces identical sequences for the same numeric seed across all browsers.
 */
export function mulberry32(seed: number): () => number {
  let state = (seed | 0) + 0x6d2b79f5;
  return () => {
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    state = (state + 0x6d2b79f5) | 0;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStringToUint32(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createShuffledIndices(length: number, rng: () => number, avoidIdentity: boolean): number[] {
  const indices = Array.from({ length }, (_, idx) => idx);
  if (length <= 1) return indices;

  for (let i = length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = indices[i];
    indices[i] = indices[j];
    indices[j] = tmp;
  }

  if (avoidIdentity && indices.every((val, idx) => val === idx)) {
    const first = indices[0];
    indices[0] = indices[1];
    indices[1] = first;
  }

  return indices;
}

export function normalizeSeed(seed: number): number {
  if (!Number.isFinite(seed)) return 2026;
  const normalized = Math.abs(Math.trunc(seed)) % 999999;
  return normalized === 0 ? 2026 : normalized;
}

export function generateNextSeed(currentSeed: number): number {
  const rng = mulberry32(normalizeSeed(currentSeed) + (Date.now() & 0xffff));
  return Math.max(1000, Math.floor(rng() * 900000) + 10000);
}

function shuffleQuestionOptions(question: Question, seed: number, originalIndex: number): {
  question: Question;
  optionOriginIndices?: number[];
} {
  if (question.type !== 'multiple-choice' || !question.options || question.options.length < 2) {
    return { question };
  }

  const questionSalt = hashStringToUint32(`${seed}:${question.id}:${originalIndex}`);
  const rng = mulberry32(questionSalt);
  const perm = createShuffledIndices(question.options.length, rng, true);

  const originalCorrect = Math.min(
    Math.max(0, question.correctOptionIndex ?? 0),
    question.options.length - 1,
  );
  const shuffledOptions = perm.map((origIdx) => question.options![origIdx]);
  const newCorrectIndex = perm.indexOf(originalCorrect);

  return {
    question: {
      ...question,
      options: shuffledOptions,
      correctOptionIndex: newCorrectIndex >= 0 ? newCorrectIndex : 0,
    },
    optionOriginIndices: perm,
  };
}

export function buildExamGroup(
  questions: Question[],
  group: 'A' | 'B',
  seed: number,
  mode: ShuffleMode,
): RenderedExamGroup {
  const safeSeed = normalizeSeed(seed);

  if (group === 'A') {
    return {
      group: 'A',
      seed: safeSeed,
      mode,
      items: questions.map((question, idx) => ({
        displayNumber: idx + 1,
        originalNumber: idx + 1,
        question,
      })),
    };
  }

  const orderIndices =
    mode === 'questions-and-options'
      ? createShuffledIndices(questions.length, mulberry32(safeSeed ^ 0x51a7b3), true)
      : Array.from({ length: questions.length }, (_, idx) => idx);

  const items: RenderedQuestionItem[] = orderIndices.map((origIdx, displayIdx) => {
    const baseQuestion = questions[origIdx];
    const { question, optionOriginIndices } = shuffleQuestionOptions(baseQuestion, safeSeed, origIdx);
    return {
      displayNumber: displayIdx + 1,
      originalNumber: origIdx + 1,
      question,
      optionOriginIndices,
    };
  });

  return {
    group: 'B',
    seed: safeSeed,
    mode,
    items,
  };
}

export interface AnswerKeyEntry {
  displayNumber: number;
  originalNumberA: number;
  questionId: string;
  type: Question['type'];
  points: number;
  outcomeCode: string;
  answerLabel: string;
  correctOptionLetter?: string;
}

export interface AnswerKeyComparisonRow {
  rowNumber: number;
  groupA?: AnswerKeyEntry;
  groupB?: AnswerKeyEntry;
}

export interface OutcomeSummaryRow {
  code: string;
  questionNumbersA: number[];
  totalPoints: number;
}

export interface ExamAnswerKeyReport {
  groupA: AnswerKeyEntry[];
  groupB: AnswerKeyEntry[];
  comparisonRows: AnswerKeyComparisonRow[];
  openEndedItems: RenderedQuestionItem[];
  outcomeSummary: OutcomeSummaryRow[];
  totalPoints: number;
}

function toAnswerKeyEntry(item: RenderedQuestionItem): AnswerKeyEntry {
  const q = item.question;
  return {
    displayNumber: item.displayNumber,
    originalNumberA: item.originalNumber,
    questionId: q.id,
    type: q.type,
    points: q.points,
    outcomeCode: q.outcomeCode?.trim() || '-',
    answerLabel: getQuestionAnswerLabel(q),
    correctOptionLetter:
      q.type === 'multiple-choice'
        ? OPTION_LETTERS[q.correctOptionIndex ?? 0] ?? 'A'
        : undefined,
  };
}

export function buildAnswerKeyReport(
  questions: Question[],
  seed: number,
  mode: ShuffleMode,
): ExamAnswerKeyReport {
  const renderedA = buildExamGroup(questions, 'A', seed, mode);
  const renderedB = buildExamGroup(questions, 'B', seed, mode);

  const groupA = renderedA.items.map(toAnswerKeyEntry);
  const groupB = renderedB.items.map(toAnswerKeyEntry);

  const maxLen = Math.max(groupA.length, groupB.length);
  const comparisonRows: AnswerKeyComparisonRow[] = [];
  for (let i = 0; i < maxLen; i += 1) {
    comparisonRows.push({
      rowNumber: i + 1,
      groupA: groupA[i],
      groupB: groupB[i],
    });
  }

  const openEndedItems = renderedA.items.filter((it) => it.question.type === 'open-ended');

  const outcomeMap = new Map<string, { nums: number[]; points: number }>();
  for (const item of renderedA.items) {
    const code = item.question.outcomeCode?.trim() || 'Belirtilmemiş';
    const existing = outcomeMap.get(code) ?? { nums: [], points: 0 };
    existing.nums.push(item.displayNumber);
    existing.points += Number(item.question.points) || 0;
    outcomeMap.set(code, existing);
  }

  const outcomeSummary: OutcomeSummaryRow[] = [...outcomeMap.entries()].map(([code, data]) => ({
    code,
    questionNumbersA: data.nums,
    totalPoints: Math.round(data.points * 100) / 100,
  }));

  const totalPoints = questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0);

  return {
    groupA,
    groupB,
    comparisonRows,
    openEndedItems,
    outcomeSummary,
    totalPoints: Math.round(totalPoints * 100) / 100,
  };
}
