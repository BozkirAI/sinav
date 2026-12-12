import { describe, it, expect } from 'vitest';
import {
  buildExternalCopyablePrompt,
  BUILTIN_FREE_MODELS,
  parseAiQuestionsJson,
} from '../openrouter';

describe('OpenRouter JSON parser, prompt builder, and model catalog', () => {
  it('contains all 5 required built-in free models', () => {
    const ids = BUILTIN_FREE_MODELS.map((m) => m.id);
    expect(ids).toContain('openrouter/free');
    expect(ids).toContain('nvidia/nemotron-3-ultra-550b-a55b:free');
    expect(ids).toContain('google/gemma-4-31b-it:free');
    expect(ids).toContain('google/gemma-4-26b-a4b-it:free');
    expect(ids).toContain('nvidia/nemotron-3.5-lightning:free');
  });

  it('parses fenced JSON with letter answer normalization and open-ended rubrics', () => {
    const raw = `İşte istediğiniz sorular:
\`\`\`json
{
  "questions": [
    {
      "type": "multiple-choice",
      "text": "2^4 kaçtır?",
      "points": 10,
      "outcomeCode": "MAT.9.1.2",
      "options": ["A) 8", "B) 12", "C) 16", "D) 32"],
      "correctAnswer": "C"
    },
    {
      "type": "open-ended",
      "text": "Ohm yasasını açıklayınız.",
      "points": 20,
      "rubric": [
        { "criterion": "V = I * R bağıntısını yazar", "points": 10 },
        { "criterion": "Birimleri doğru belirtir", "points": 10 }
      ]
    }
  ]
}
\`\`\``;

    const questions = parseAiQuestionsJson(raw, 10, 4);
    expect(questions).toHaveLength(2);
    expect(questions[0].type).toBe('multiple-choice');
    expect(questions[0].options).toEqual(['8', '12', '16', '32']);
    expect(questions[0].correctOptionIndex).toBe(2);
    expect(questions[1].type).toBe('open-ended');
    expect(questions[1].rubric).toHaveLength(2);
  });

  it('throws a clear Turkish fallback message on malformed JSON', () => {
    expect(() => parseAiQuestionsJson('Bu bir JSON yanıtı değildir.')).toThrow(
      /Model geçerli JSON döndürmedi/i,
    );
  });

  it('generates a copyable prompt aligned with the quick text importer format', () => {
    const prompt = buildExternalCopyablePrompt({
      subject: 'Matematik',
      grade: 9,
      topicOrNotes: 'Üslü sayılar',
      outcomeCode: 'MAT.9.1.2',
      questionType: 'multiple-choice',
      count: 3,
      pointsEach: 10,
      difficulty: 'orta',
      optionCount: 5,
    });
    expect(prompt).toContain('9. sınıf Matematik');
    expect(prompt).toContain('MAT.9.1.2');
    expect(prompt).toContain('E) Beşinci seçenek');
    expect(prompt).toContain('Cevap: B');
  });
});
