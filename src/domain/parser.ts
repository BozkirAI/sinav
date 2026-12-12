import type { Question, RubricItem } from './types';
import { createId, OPTION_LETTERS } from './scoring';

export interface ParseQuestionsResult {
  questions: Question[];
  warnings: string[];
}

const QUESTION_START_RE = /^(?:(?:Soru|SORU)\s*)?(\d{1,3})\s*[.):\-]\s+(.+)$/;
const OPTION_LINE_RE = /^(\*?)\s*\(?([A-Ea-e])\)?\s*[).:\-]\s*(.+)$/;
const ANSWER_LINE_RE = /^(?:Doğru\s+Cevap|Dogru\s+Cevap|Cevap|Yanıt|Yanit|Anahtar)\s*[:=\-]\s*(.+)$/i;
const RUBRIC_HEADER_RE = /^(?:Rubrik|Puanlama|Ölçütler|Olcutler)\s*[:\-]?\s*(.*)$/i;
const RUBRIC_BULLET_RE = /^(?:[-•*]|\d+\))\s+(.+)$/;
const OUTCOME_INLINE_RE = /\[(?:Kazanım|Kazanim)?\s*:?\s*([A-ZÇĞİÖŞÜ0-9._-]{3,32})\]/i;
const POINTS_INLINE_RE = /(?:\(|\[)\s*(\d+(?:[.,]\d+)?)\s*(?:puan|p)\s*(?:\)|\])/i;

function splitInlineOptions(line: string): Array<{ letter: string; text: string; starred: boolean }> | null {
  const matches = [...line.matchAll(/(?:^|\s)(\*?)\(?([A-Ea-e])\)?[).]\s+/g)];
  if (matches.length < 2) return null;

  const firstIndex = matches[0].index ?? 0;
  if (firstIndex > 2) return null;

  const result: Array<{ letter: string; text: string; starred: boolean }> = [];
  for (let i = 0; i < matches.length; i += 1) {
    const current = matches[i];
    const next = matches[i + 1];
    const start = (current.index ?? 0) + current[0].length;
    const end = next ? (next.index ?? line.length) : line.length;
    const rawText = line.slice(start, end).trim();
    const starred = current[1] === '*' || /\*$/.test(rawText);
    const cleaned = rawText.replace(/\s*\*$/, '').trim();
    result.push({
      letter: current[2].toUpperCase(),
      text: cleaned,
      starred,
    });
  }
  return result;
}

function extractPointsAndOutcome(text: string): {
  cleaned: string;
  points?: number;
  outcomeCode?: string;
} {
  let cleaned = text;
  let points: number | undefined;
  let outcomeCode: string | undefined;

  const pMatch = cleaned.match(POINTS_INLINE_RE);
  if (pMatch) {
    const parsed = Number(pMatch[1].replace(',', '.'));
    if (Number.isFinite(parsed) && parsed > 0) {
      points = parsed;
    }
    cleaned = cleaned.replace(POINTS_INLINE_RE, ' ').trim();
  }

  const oMatch = cleaned.match(OUTCOME_INLINE_RE);
  if (oMatch) {
    outcomeCode = oMatch[1].trim();
    cleaned = cleaned.replace(OUTCOME_INLINE_RE, ' ').trim();
  }

  return { cleaned: cleaned.replace(/\s{2,}/g, ' ').trim(), points, outcomeCode };
}

function parseRubricEntry(line: string): RubricItem {
  const { cleaned, points } = extractPointsAndOutcome(line);
  return {
    id: createId('rub'),
    criterion: cleaned || line.trim(),
    points: points ?? 5,
  };
}

function finalizeBlock(lines: string[], defaultPoints: number): Question | null {
  if (lines.length === 0) return null;

  const stemLines: string[] = [];
  const optionsMap = new Map<string, string>();
  const rubricItems: RubricItem[] = [];
  let answerRaw = '';
  let starredOptionLetter = '';
  let points: number | undefined;
  let outcomeCode: string | undefined;
  let inRubricSection = false;
  let optionsStarted = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const answerMatch = line.match(ANSWER_LINE_RE);
    if (answerMatch) {
      answerRaw = answerMatch[1].trim();
      inRubricSection = false;
      continue;
    }

    const rubricHeaderMatch = line.match(RUBRIC_HEADER_RE);
    if (rubricHeaderMatch) {
      inRubricSection = true;
      const tail = rubricHeaderMatch[1].trim();
      if (tail) {
        for (const chunk of tail.split(/[;|]/)) {
          if (chunk.trim()) rubricItems.push(parseRubricEntry(chunk.trim()));
        }
      }
      continue;
    }

    if (inRubricSection) {
      const bulletMatch = line.match(RUBRIC_BULLET_RE);
      rubricItems.push(parseRubricEntry(bulletMatch ? bulletMatch[1] : line));
      continue;
    }

    const inlineOpts = splitInlineOptions(line);
    if (inlineOpts && inlineOpts.length >= 2) {
      optionsStarted = true;
      for (const opt of inlineOpts) {
        optionsMap.set(opt.letter, opt.text);
        if (opt.starred) starredOptionLetter = opt.letter;
      }
      continue;
    }

    const optMatch = line.match(OPTION_LINE_RE);
    if (optMatch) {
      optionsStarted = true;
      const letter = optMatch[2].toUpperCase();
      let optText = optMatch[3].trim();
      if (optMatch[1] === '*' || /\*$/.test(optText)) {
        starredOptionLetter = letter;
        optText = optText.replace(/\s*\*$/, '').trim();
      }
      optionsMap.set(letter, optText);
      continue;
    }

    const extracted = extractPointsAndOutcome(line);
    if (extracted.points !== undefined && points === undefined) points = extracted.points;
    if (extracted.outcomeCode && !outcomeCode) outcomeCode = extracted.outcomeCode;

    if (!optionsStarted) {
      stemLines.push(extracted.cleaned);
    } else if (optionsMap.size > 0) {
      const lastKey = [...optionsMap.keys()][optionsMap.size - 1];
      optionsMap.set(lastKey, `${optionsMap.get(lastKey) ?? ''} ${extracted.cleaned}`.trim());
    }
  }

  const stem = stemLines.join('\n').trim();
  if (!stem) return null;

  // Multiple choice
  if (optionsMap.size >= 2) {
    const targetCount = optionsMap.has('E') ? 5 : 4;
    const options: string[] = [];
    for (let i = 0; i < targetCount; i += 1) {
      options.push(optionsMap.get(OPTION_LETTERS[i]) ?? '');
    }

    let correctIdx = 0;
    const answerLetterMatch = (answerRaw || starredOptionLetter).toUpperCase().match(/\b([A-E])\b|^([A-E])/);
    if (answerLetterMatch) {
      const letter = answerLetterMatch[1] || answerLetterMatch[2];
      const idx = OPTION_LETTERS.indexOf(letter as (typeof OPTION_LETTERS)[number]);
      if (idx >= 0 && idx < options.length) {
        correctIdx = idx;
      }
    }

    return {
      id: createId('q'),
      type: 'multiple-choice',
      text: stem,
      points: points ?? defaultPoints,
      outcomeCode: outcomeCode ?? '',
      options,
      correctOptionIndex: correctIdx,
    };
  }

  // True / False
  const normAnswer = answerRaw.toLocaleLowerCase('tr-TR');
  const isTrueFalseHint =
    /\(\s*d\s*\/\s*y\s*\)|\(\s*doğru\s*\/\s*yanlış\s*\)/i.test(stem) ||
    ['d', 'y', 'doğru', 'dogru', 'yanlış', 'yanlis', 'true', 'false'].includes(normAnswer);

  if (isTrueFalseHint) {
    const isFalse = ['y', 'yanlış', 'yanlis', 'false'].includes(normAnswer);
    return {
      id: createId('q'),
      type: 'true-false',
      text: stem.replace(/\(\s*(?:d\s*\/\s*y|doğru\s*\/\s*yanlış)\s*\)/gi, '').trim(),
      points: points ?? Math.min(defaultPoints, 5),
      outcomeCode: outcomeCode ?? '',
      correctBoolean: !isFalse,
    };
  }

  // Fill-in-the-blank
  if (/_{3,}|\.{4,}/.test(stem) && rubricItems.length === 0) {
    return {
      id: createId('q'),
      type: 'fill-blank',
      text: stem,
      points: points ?? Math.min(defaultPoints, 5),
      outcomeCode: outcomeCode ?? '',
      blankAnswer: answerRaw,
    };
  }

  // Open-ended / Classic
  const effectivePoints = points ?? Math.max(defaultPoints, 15);
  const finalRubric: RubricItem[] =
    rubricItems.length > 0
      ? rubricItems
      : answerRaw
        ? [{ id: createId('rub'), criterion: `Beklenen yanıt: ${answerRaw}`, points: effectivePoints }]
        : [{ id: createId('rub'), criterion: 'Doğru ve eksiksiz açıklama/çözüm', points: effectivePoints }];

  return {
    id: createId('q'),
    type: 'open-ended',
    text: stem,
    points: effectivePoints,
    outcomeCode: outcomeCode ?? '',
    answerLines: 4,
    rubric: finalRubric,
  };
}

export function parseQuestionsFromText(rawText: string, defaultPoints = 10): ParseQuestionsResult {
  const warnings: string[] = [];
  const normalized = rawText.replace(/\r\n?/g, '\n').trim();
  if (!normalized) {
    return { questions: [], warnings: ['İçe aktarılacak metin boş.'] };
  }

  const lines = normalized.split('\n');
  const blocks: string[][] = [];
  let currentBlock: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    const startMatch = trimmed.match(QUESTION_START_RE);

    if (startMatch) {
      if (currentBlock.length > 0) {
        blocks.push(currentBlock);
      }
      currentBlock = [startMatch[2].trim()];
    } else if (trimmed === '' && currentBlock.length > 0) {
      // Check if previous line already had an answer; blank lines after an answer naturally separate blocks
      const lastLine = currentBlock[currentBlock.length - 1] ?? '';
      if (ANSWER_LINE_RE.test(lastLine)) {
        blocks.push(currentBlock);
        currentBlock = [];
      }
    } else if (trimmed !== '') {
      currentBlock.push(trimmed);
    }
  }

  if (currentBlock.length > 0) {
    blocks.push(currentBlock);
  }

  const questions: Question[] = [];
  blocks.forEach((block, index) => {
    const parsed = finalizeBlock(block, defaultPoints);
    if (parsed) {
      questions.push(parsed);
    } else {
      warnings.push(`${index + 1}. blok soru olarak ayrıştırılamadı.`);
    }
  });

  if (questions.length === 0) {
    warnings.push('Geçerli soru bulunamadı. Soruları "1. Soru metni..." biçiminde numaralandırın.');
  }

  return { questions, warnings };
}
