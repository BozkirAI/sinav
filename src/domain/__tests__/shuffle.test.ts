import { describe, it, expect } from 'vitest';
import { buildAnswerKeyReport, buildExamGroup } from '../shuffle';
import { createMath9Template } from '../../templates/defaultTemplate';

describe('A/B group deterministic shuffler and answer key mapping', () => {
  const template = createMath9Template();

  it('produces identical Group B results for the same seed', () => {
    const b1 = buildExamGroup(template.questions, 'B', 424242, 'questions-and-options');
    const b2 = buildExamGroup(template.questions, 'B', 424242, 'questions-and-options');

    expect(b1.items.map((i) => i.question.id)).toEqual(b2.items.map((i) => i.question.id));
    expect(b1.items.map((i) => i.question.options)).toEqual(b2.items.map((i) => i.question.options));
    expect(b1.items.map((i) => i.question.correctOptionIndex)).toEqual(
      b2.items.map((i) => i.question.correctOptionIndex),
    );
  });

  it('preserves exact correct option text for every multiple-choice question in options-only mode', () => {
    const groupA = buildExamGroup(template.questions, 'A', 98765, 'options-only');
    const groupB = buildExamGroup(template.questions, 'B', 98765, 'options-only');

    expect(groupB.items.map((i) => i.question.id)).toEqual(groupA.items.map((i) => i.question.id));

    for (let i = 0; i < groupA.items.length; i += 1) {
      const qa = groupA.items[i].question;
      const qb = groupB.items[i].question;
      if (qa.type === 'multiple-choice') {
        const correctTextA = qa.options![qa.correctOptionIndex!];
        const correctTextB = qb.options![qb.correctOptionIndex!];
        expect(correctTextB).toBe(correctTextA);
        expect(qb.options).not.toEqual(qa.options);
      }
    }
  });

  it('shuffles both question order and options while keeping answer key mapping exact', () => {
    const groupA = buildExamGroup(template.questions, 'A', 202609, 'questions-and-options');
    const groupB = buildExamGroup(template.questions, 'B', 202609, 'questions-and-options');
    const report = buildAnswerKeyReport(template.questions, 202609, 'questions-and-options');

    expect(groupB.items.map((i) => i.question.id)).not.toEqual(
      groupA.items.map((i) => i.question.id),
    );

    for (const bEntry of report.groupB) {
      const origA = groupA.items[bEntry.originalNumberA - 1].question;
      const renderedB = groupB.items[bEntry.displayNumber - 1].question;
      expect(renderedB.id).toBe(origA.id);
      if (origA.type === 'multiple-choice') {
        expect(renderedB.options![renderedB.correctOptionIndex!]).toBe(
          origA.options![origA.correctOptionIndex!],
        );
      }
    }

    expect(report.totalPoints).toBe(100);
    expect(report.openEndedItems.length).toBe(2);
    expect(report.outcomeSummary.reduce((sum, row) => sum + row.totalPoints, 0)).toBe(100);
  });
});
