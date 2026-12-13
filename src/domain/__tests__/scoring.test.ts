import { describe, it, expect } from 'vitest';
import { calculateTotalPoints, createEmptyQuestion, getScoreStatus } from '../scoring';
import { createMath9Template } from '../../templates/defaultTemplate';
import { createLiterature11Template, createOpenEndedMath9Template, createPhysics10Template } from '../../templates/extraTemplates';

describe('scoring and built-in 100-point templates', () => {
  it('computes exact, under, and over 100 score statuses accurately', () => {
    const q1 = { ...createEmptyQuestion('multiple-choice'), points: 40 };
    const q2 = { ...createEmptyQuestion('open-ended'), points: 60 };
    expect(calculateTotalPoints([q1, q2])).toBe(100);
    expect(getScoreStatus([q1, q2]).status).toBe('exact');

    const under = getScoreStatus([q1]);
    expect(under.status).toBe('under');
    expect(under.diff).toBe(60);

    const over = getScoreStatus([q1, q2, { ...createEmptyQuestion('true-false'), points: 15 }]);
    expect(over.status).toBe('over');
    expect(over.diff).toBe(15);
  });

  it('ensures all 4 built-in templates sum to exactly 100 points', () => {
    expect(calculateTotalPoints(createMath9Template().questions)).toBe(100);
    expect(calculateTotalPoints(createPhysics10Template().questions)).toBe(100);
    expect(calculateTotalPoints(createLiterature11Template().questions)).toBe(100);
    const openEnded = createOpenEndedMath9Template();
    expect(calculateTotalPoints(openEnded.questions)).toBe(100);
    expect(openEnded.questions.every((q) => q.type === 'open-ended')).toBe(true);
  });
});
