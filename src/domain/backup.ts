import type {
  AnswerSpaceStyle,
  BackupPayload,
  ExamDraft,
  Question,
  QuestionImagePosition,
  QuestionType,
  RubricItem,
} from './types';
import { createId } from './scoring';

const VALID_TYPES: QuestionType[] = ['multiple-choice', 'open-ended', 'true-false', 'fill-blank'];
const VALID_SPACE_STYLES: AnswerSpaceStyle[] = ['blank', 'box', 'lines', 'grid'];
const VALID_IMG_POSITIONS: QuestionImagePosition[] = ['above', 'below', 'right'];

function sanitizeImageDataUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown, fallback: number, min: number, max: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function sanitizeQuestion(raw: unknown): Question | null {
  if (!isRecord(raw)) return null;
  const rawType = asString(raw.type, 'multiple-choice') as QuestionType;
  const type: QuestionType = VALID_TYPES.includes(rawType) ? rawType : 'multiple-choice';
  const text = asString(raw.text).trim();
  const points = asNumber(raw.points, 10, 1, 100);
  const id = asString(raw.id).trim() || createId('q');
  const outcomeCode = asString(raw.outcomeCode).trim();
  const imageDataUrl = sanitizeImageDataUrl(raw.imageDataUrl);
  const rawImgPos = asString(raw.imagePosition) as QuestionImagePosition;
  const imagePosition = VALID_IMG_POSITIONS.includes(rawImgPos) ? rawImgPos : undefined;
  const imageWidthPct =
    raw.imageWidthPct !== undefined
      ? Math.trunc(asNumber(raw.imageWidthPct, 70, 25, 100))
      : undefined;
  const imageCaption = asString(raw.imageCaption).trim() || undefined;
  const pageBreakBefore = typeof raw.pageBreakBefore === 'boolean' ? raw.pageBreakBefore : undefined;

  const sharedMedia = {
    ...(imageDataUrl ? { imageDataUrl, imagePosition, imageWidthPct, imageCaption } : {}),
    ...(pageBreakBefore ? { pageBreakBefore } : {}),
  };

  if (type === 'multiple-choice') {
    const rawOpts = Array.isArray(raw.options)
      ? raw.options.map((o) => asString(o)).slice(0, 5)
      : ['', '', '', ''];
    while (rawOpts.length < 4) rawOpts.push('');
    const correctOptionIndex = Math.trunc(asNumber(raw.correctOptionIndex, 0, 0, rawOpts.length - 1));
    return {
      id,
      type,
      text,
      points,
      outcomeCode,
      options: rawOpts,
      correctOptionIndex,
      ...sharedMedia,
    };
  }

  if (type === 'true-false') {
    return {
      id,
      type,
      text,
      points,
      outcomeCode,
      correctBoolean: typeof raw.correctBoolean === 'boolean' ? raw.correctBoolean : true,
      ...sharedMedia,
    };
  }

  if (type === 'fill-blank') {
    return {
      id,
      type,
      text,
      points,
      outcomeCode,
      blankAnswer: asString(raw.blankAnswer).trim(),
      ...sharedMedia,
    };
  }

  const rubric: RubricItem[] = Array.isArray(raw.rubric)
    ? raw.rubric
        .filter(isRecord)
        .map((item) => ({
          id: asString(item.id).trim() || createId('rub'),
          criterion: asString(item.criterion).trim() || 'Ölçüt',
          points: asNumber(item.points, 5, 0, 100),
        }))
    : [];

  const rawStyle = asString(raw.answerSpaceStyle) as AnswerSpaceStyle;
  const answerSpaceStyle = VALID_SPACE_STYLES.includes(rawStyle) ? rawStyle : undefined;
  const answerHeightMm =
    raw.answerHeightMm !== undefined
      ? Math.trunc(asNumber(raw.answerHeightMm, 45, 15, 150))
      : undefined;

  return {
    id,
    type: 'open-ended',
    text,
    points,
    outcomeCode,
    answerLines: Math.trunc(asNumber(raw.answerLines, 4, 2, 16)),
    ...(answerSpaceStyle ? { answerSpaceStyle } : {}),
    ...(answerHeightMm !== undefined ? { answerHeightMm } : {}),
    rubric,
    ...sharedMedia,
  };
}

function sanitizeDraft(raw: unknown): ExamDraft | null {
  if (!isRecord(raw) || !isRecord(raw.header)) return null;
  const h = raw.header;
  const rawQuestions = Array.isArray(raw.questions) ? raw.questions : [];
  const questions = rawQuestions.map(sanitizeQuestion).filter((q): q is Question => q !== null);
  const layoutRaw = isRecord(raw.layout) ? raw.layout : {};

  return {
    id: asString(raw.id).trim() || createId('draft'),
    updatedAt: asNumber(raw.updatedAt, Date.now(), 0, Number.MAX_SAFE_INTEGER),
    shuffleSeed: Math.trunc(asNumber(raw.shuffleSeed, 202611, 1, 999999)),
    shuffleMode:
      raw.shuffleMode === 'options-only' ? 'options-only' : 'questions-and-options',
    layout: {
      columns: layoutRaw.columns === 1 ? 1 : 2,
      fontFamily: layoutRaw.fontFamily === 'sans' ? 'sans' : 'serif',
      opticalOptionCount: layoutRaw.opticalOptionCount === 5 ? 5 : 4,
      opticalQuestionCount:
        layoutRaw.opticalQuestionCount === 'auto'
          ? 'auto'
          : typeof layoutRaw.opticalQuestionCount === 'number'
            ? Math.trunc(asNumber(layoutRaw.opticalQuestionCount, 20, 5, 60))
            : 'auto',
      ...(layoutRaw.fontSizePt !== undefined
        ? { fontSizePt: asNumber(layoutRaw.fontSizePt, 10.5, 9, 13) }
        : {}),
      ...(layoutRaw.questionGapMm !== undefined
        ? { questionGapMm: Math.trunc(asNumber(layoutRaw.questionGapMm, 11, 4, 24)) }
        : {}),
      ...(layoutRaw.pageMarginMm !== undefined
        ? { pageMarginMm: Math.trunc(asNumber(layoutRaw.pageMarginMm, 12, 8, 18)) }
        : {}),
      ...(typeof layoutRaw.showOutcomeCodes === 'boolean'
        ? { showOutcomeCodes: layoutRaw.showOutcomeCodes }
        : {}),
      ...(typeof layoutRaw.showPointsPerQuestion === 'boolean'
        ? { showPointsPerQuestion: layoutRaw.showPointsPerQuestion }
        : {}),
      ...(typeof layoutRaw.showGroupStamp === 'boolean'
        ? { showGroupStamp: layoutRaw.showGroupStamp }
        : {}),
      ...(typeof layoutRaw.showColumnRule === 'boolean'
        ? { showColumnRule: layoutRaw.showColumnRule }
        : {}),
      ...(typeof layoutRaw.footerNote === 'string' && layoutRaw.footerNote.trim()
        ? { footerNote: layoutRaw.footerNote.trim() }
        : {}),
    },
    header: {
      schoolName: asString(h.schoolName, 'Atatürk Anadolu Lisesi'),
      academicYear: asString(h.academicYear, '2026-2027'),
      examTitle: asString(h.examTitle, '1. Dönem 1. Yazılı Sınavı'),
      subject: asString(h.subject, 'Matematik'),
      grade: Math.trunc(asNumber(h.grade, 9, 5, 12)),
      date: asString(h.date, ''),
      durationMinutes: Math.trunc(asNumber(h.durationMinutes, 40, 10, 180)),
      teacherName: asString(h.teacherName, ''),
      showStudentBox: typeof h.showStudentBox === 'boolean' ? h.showStudentBox : true,
      instructions: asString(h.instructions, ''),
      ...(sanitizeImageDataUrl(h.schoolLogoDataUrl)
        ? { schoolLogoDataUrl: sanitizeImageDataUrl(h.schoolLogoDataUrl) }
        : {}),
    },
    questions,
  };
}

export function createBackupPayload(
  drafts: ExamDraft[],
  questionBank: Question[],
  activeDraftId?: string,
): BackupPayload {
  return {
    version: 1,
    app: 'bozkiredu-sinav',
    exportedAt: new Date().toISOString(),
    activeDraftId,
    drafts,
    questionBank,
  };
}

export function serializeBackup(payload: BackupPayload): string {
  return JSON.stringify(payload, null, 2);
}

export function parseAndValidateBackup(jsonText: string): BackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('JSON dosyası okunamadı. Dosya bozuk veya eksik olabilir.');
  }

  if (!isRecord(parsed)) {
    throw new Error('Geçersiz yedek biçimi: kök nesne bulunamadı.');
  }

  if (parsed.app !== 'bozkiredu-sinav') {
    throw new Error('Bu dosya BozkırEdu Sınav Stüdyosu yedeği değil.');
  }

  const rawDrafts = Array.isArray(parsed.drafts) ? parsed.drafts : [];
  const drafts = rawDrafts.map(sanitizeDraft).filter((d): d is ExamDraft => d !== null);

  const rawBank = Array.isArray(parsed.questionBank) ? parsed.questionBank : [];
  const questionBank = rawBank.map(sanitizeQuestion).filter((q): q is Question => q !== null);

  if (drafts.length === 0 && questionBank.length === 0) {
    throw new Error('Yedek dosyasında içe aktarılacak sınav taslağı veya soru bulunamadı.');
  }

  return {
    version: 1,
    app: 'bozkiredu-sinav',
    exportedAt: asString(parsed.exportedAt, new Date().toISOString()),
    activeDraftId: typeof parsed.activeDraftId === 'string' ? parsed.activeDraftId : drafts[0]?.id,
    drafts,
    questionBank,
  };
}
