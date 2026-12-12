import { describe, it, expect } from 'vitest';
import { parseQuestionsFromText } from '../parser';

describe('parseQuestionsFromText', () => {
  it('parses multiple-choice, true/false, fill-blank, and open-ended rubric questions', () => {
    const sample = `
1. 2x + 4 = 12 denkleminde x kaçtır? (10 puan) [MAT.9.1.2]
A) 2
B) 4
C) 6
D) 8
Cevap: B

2. Bir üçgenin dış açıları toplamı 360 derecedir. (D/Y) (5 puan)
Cevap: Doğru

3. Birim zamandaki yer değiştirmeye ............... denir. (5 puan) [FİZ.9.3.1]
Cevap: hız

4. Doğal sayı ile tam sayı arasındaki farkı örnekle açıklayınız. (20 puan) [MAT.9.1.1]
Rubrik:
- Doğal sayıların 0'dan başladığını belirtir (10 puan)
- Negatif tam sayı örneği verir (10 puan)
`;

    const result = parseQuestionsFromText(sample);
    expect(result.warnings).toHaveLength(0);
    expect(result.questions).toHaveLength(4);

    const [q1, q2, q3, q4] = result.questions;
    expect(q1.type).toBe('multiple-choice');
    expect(q1.points).toBe(10);
    expect(q1.outcomeCode).toBe('MAT.9.1.2');
    expect(q1.options).toEqual(['2', '4', '6', '8']);
    expect(q1.correctOptionIndex).toBe(1);

    expect(q2.type).toBe('true-false');
    expect(q2.correctBoolean).toBe(true);
    expect(q2.points).toBe(5);

    expect(q3.type).toBe('fill-blank');
    expect(q3.blankAnswer).toBe('hız');
    expect(q3.outcomeCode).toBe('FİZ.9.3.1');

    expect(q4.type).toBe('open-ended');
    expect(q4.points).toBe(20);
    expect(q4.rubric).toHaveLength(2);
    expect(q4.rubric?.[0].points).toBe(10);
  });

  it('parses inline options and starred correct option markers', () => {
    const sample = `
1. 5! değeri kaçtır?
A) 24  B) 60  *C) 120  D) 240  E) 720
`;
    const result = parseQuestionsFromText(sample, 12);
    expect(result.questions).toHaveLength(1);
    const [q] = result.questions;
    expect(q.type).toBe('multiple-choice');
    expect(q.options).toEqual(['24', '60', '120', '240', '720']);
    expect(q.correctOptionIndex).toBe(2);
    expect(q.points).toBe(12);
  });

  it('returns warning on empty text', () => {
    const result = parseQuestionsFromText('   ');
    expect(result.questions).toHaveLength(0);
    expect(result.warnings.length).toBeGreaterThan(0);
  });
});
