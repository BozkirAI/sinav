import { describe, it, expect } from 'vitest';
import { createBackupPayload, parseAndValidateBackup, serializeBackup } from '../backup';
import { createMath9Template } from '../../templates/defaultTemplate';

describe('JSON backup export/import validation', () => {
  it('round-trips drafts and question bank losslessly', () => {
    const draft = createMath9Template();
    const bank = [draft.questions[0], draft.questions[7]];
    const payload = createBackupPayload([draft], bank, draft.id);
    const json = serializeBackup(payload);
    const restored = parseAndValidateBackup(json);

    expect(restored.app).toBe('bozkiredu-sinav');
    expect(restored.drafts).toHaveLength(1);
    expect(restored.drafts[0].header.subject).toBe(draft.header.subject);
    expect(restored.drafts[0].questions).toHaveLength(draft.questions.length);
    expect(restored.questionBank).toHaveLength(2);
  });

  it('rejects malformed JSON and foreign application files', () => {
    expect(() => parseAndValidateBackup('{not json')).toThrow(/okunamadı/i);
    expect(() =>
      parseAndValidateBackup(JSON.stringify({ app: 'other-app', drafts: [] })),
    ).toThrow(/BozkırEdu Sınav Stüdyosu yedeği değil/i);
  });

  it('sanitizes out-of-range grade and option index values', () => {
    const dirty = {
      version: 1,
      app: 'bozkiredu-sinav',
      exportedAt: '2026-12-12T00:00:00Z',
      drafts: [
        {
          id: 'd1',
          header: { schoolName: 'Test Okulu', grade: 99, durationMinutes: 5 },
          questions: [
            {
              id: 'q1',
              type: 'multiple-choice',
              text: 'Soru',
              points: 10,
              options: ['A', 'B'],
              correctOptionIndex: 99,
            },
          ],
        },
      ],
      questionBank: [],
    };
    const restored = parseAndValidateBackup(JSON.stringify(dirty));
    expect(restored.drafts[0].header.grade).toBe(12);
    expect(restored.drafts[0].header.durationMinutes).toBe(10);
    expect(restored.drafts[0].questions[0].options).toHaveLength(4);
    expect(restored.drafts[0].questions[0].correctOptionIndex).toBe(3);
  });
});
