export type QuestionType = 'multiple-choice' | 'open-ended' | 'true-false' | 'fill-blank';

export type AnswerSpaceStyle = 'blank' | 'box' | 'lines' | 'grid';

export type QuestionImagePosition = 'above' | 'below' | 'right';

export interface RubricItem {
  id: string;
  criterion: string;
  points: number;
}

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  points: number;
  outcomeCode?: string;
  options?: string[];
  correctOptionIndex?: number;
  correctBoolean?: boolean;
  blankAnswer?: string;
  rubric?: RubricItem[];
  answerLines?: number;
  answerSpaceStyle?: AnswerSpaceStyle;
  answerHeightMm?: number;
  imageDataUrl?: string;
  imagePosition?: QuestionImagePosition;
  imageWidthPct?: number;
  imageCaption?: string;
  pageBreakBefore?: boolean;
}

export interface ExamHeader {
  schoolName: string;
  academicYear: string;
  examTitle: string;
  subject: string;
  grade: number;
  date: string;
  durationMinutes: number;
  teacherName: string;
  showStudentBox: boolean;
  instructions?: string;
  schoolLogoDataUrl?: string;
}

export type ShuffleMode = 'options-only' | 'questions-and-options';

export type PrintMode = 'exam-a' | 'exam-b' | 'exam-ab' | 'answer-key' | 'optical-form';

export interface ExamLayout {
  columns: 1 | 2;
  fontFamily: 'serif' | 'sans';
  opticalOptionCount: 4 | 5;
  opticalQuestionCount: number | 'auto';
  fontSizePt?: number;
  questionGapMm?: number;
  pageMarginMm?: number;
  showOutcomeCodes?: boolean;
  showPointsPerQuestion?: boolean;
  showGroupStamp?: boolean;
  showColumnRule?: boolean;
  footerNote?: string;
}

export interface ExamDraft {
  id: string;
  updatedAt: number;
  header: ExamHeader;
  questions: Question[];
  shuffleSeed: number;
  shuffleMode: ShuffleMode;
  layout: ExamLayout;
}

export type ThemeId =
  | 'pure-white'
  | 'pure-black'
  | 'warm-paper'
  | 'slate-ink'
  | 'chalkboard'
  | 'high-contrast';

export interface AppSettings {
  theme: ThemeId;
  lowRamMode: boolean;
  openRouterApiKey: string;
  openRouterModel: string;
  customModelId: string;
}

export interface BackupPayload {
  version: 1;
  app: 'bozkiredu-sinav';
  exportedAt: string;
  activeDraftId?: string;
  drafts: ExamDraft[];
  questionBank: Question[];
}

export interface RenderedQuestionItem {
  displayNumber: number;
  originalNumber: number;
  question: Question;
  optionOriginIndices?: number[];
}

export interface RenderedExamGroup {
  group: 'A' | 'B';
  seed: number;
  mode: ShuffleMode;
  items: RenderedQuestionItem[];
}

export type A4OverlayKind = 'whiteout' | 'text' | 'answer-space' | 'image';

export interface A4OverlayItem {
  id: string;
  kind: A4OverlayKind;
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  text?: string;
  fontSizePt?: number;
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
  fontFamily?: 'serif' | 'sans';
  background?: 'white' | 'transparent';
  bordered?: boolean;
  spaceStyle?: AnswerSpaceStyle;
  label?: string;
  imageDataUrl?: string;
}

export interface A4SheetPage {
  id: string;
  title: string;
  order: number;
  backgroundDataUrl?: string;
  fitMode?: 'contain' | 'cover';
  grayscaleScan?: boolean;
  overlays: A4OverlayItem[];
}
