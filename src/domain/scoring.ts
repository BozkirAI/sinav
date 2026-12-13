import type { Question, QuestionType } from './types';

export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  'multiple-choice': 'Çoktan Seçmeli',
  'open-ended': 'Açık Uçlu / Klasik',
  'true-false': 'Doğru / Yanlış',
  'fill-blank': 'Boşluk Doldurma',
};

let idCounter = 0;

export function createId(prefix = 'id'): string {
  idCounter += 1;
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}_${rand}`;
}

export function calculateTotalPoints(questions: Question[]): number {
  let total = 0;
  for (const q of questions) {
    const val = Number(q.points);
    if (Number.isFinite(val) && val > 0) {
      total += val;
    }
  }
  return Math.round(total * 100) / 100;
}

export interface ScoreStatus {
  status: 'exact' | 'under' | 'over';
  total: number;
  diff: number;
  shortLabel: string;
  detailLabel: string;
}

export function getScoreStatus(questions: Question[]): ScoreStatus {
  const total = calculateTotalPoints(questions);
  if (total === 100) {
    return {
      status: 'exact',
      total,
      diff: 0,
      shortLabel: '100 / 100 Puan',
      detailLabel: 'Toplam puan tam 100. Yazılı baskıya hazır.',
    };
  }
  if (total < 100) {
    const diff = Math.round((100 - total) * 100) / 100;
    return {
      status: 'under',
      total,
      diff,
      shortLabel: `${total} / 100 Puan (-${diff})`,
      detailLabel: `Toplam puan 100'den ${diff} puan eksik.`,
    };
  }
  const diff = Math.round((total - 100) * 100) / 100;
  return {
    status: 'over',
    total,
    diff,
    shortLabel: `${total} / 100 Puan (+${diff})`,
    detailLabel: `Toplam puan 100'ü ${diff} puan aşıyor.`,
  };
}

export function getQuestionAnswerLabel(q: Question): string {
  switch (q.type) {
    case 'multiple-choice': {
      const idx = q.correctOptionIndex ?? 0;
      return OPTION_LETTERS[idx] ?? 'A';
    }
    case 'true-false':
      return q.correctBoolean === false ? 'Yanlış (Y)' : 'Doğru (D)';
    case 'fill-blank':
      return q.blankAnswer?.trim() || 'Belirtilmedi';
    case 'open-ended':
      return q.rubric && q.rubric.length > 0
        ? `Rubrik (${q.rubric.length} ölçüt)`
        : 'Açık uçlu';
  }
}

export function createEmptyQuestion(type: QuestionType): Question {
  const id = createId('q');
  switch (type) {
    case 'multiple-choice':
      return {
        id,
        type,
        text: '',
        points: 10,
        outcomeCode: '',
        options: ['', '', '', ''],
        correctOptionIndex: 0,
      };
    case 'open-ended':
      return {
        id,
        type,
        text: '',
        points: 15,
        outcomeCode: '',
        answerSpaceStyle: 'blank',
        answerHeightMm: 45,
        answerLines: 4,
        rubric: [
          { id: createId('rub'), criterion: 'Verilenleri doğru biçimde belirler', points: 5 },
          { id: createId('rub'), criterion: 'Çözüm adımlarını eksiksiz yazar', points: 5 },
          { id: createId('rub'), criterion: 'Doğru sonuca ulaşır ve birimi yazar', points: 5 },
        ],
      };
    case 'true-false':
      return {
        id,
        type,
        text: '',
        points: 5,
        outcomeCode: '',
        correctBoolean: true,
      };
    case 'fill-blank':
      return {
        id,
        type,
        text: '............... boşluğunu uygun kavramla doldurunuz.',
        points: 5,
        outcomeCode: '',
        blankAnswer: '',
      };
  }
}

export function cloneQuestionWithNewId(q: Question): Question {
  return {
    ...q,
    id: createId('q'),
    options: q.options ? [...q.options] : undefined,
    rubric: q.rubric ? q.rubric.map((r) => ({ ...r, id: createId('rub') })) : undefined,
  };
}
