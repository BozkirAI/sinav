import { lazy, Suspense, useMemo } from 'react';
import type { ExamDraft, ExamLayout, PrintMode, ShuffleMode } from '../domain/types';
import { buildExamGroup } from '../domain/shuffle';
import { ExamSheet } from './ExamSheet';
import { IconShuffle } from './Icons';

const AnswerKeySheet = lazy(() =>
  import('./AnswerKeySheet').then((m) => ({ default: m.AnswerKeySheet })),
);
const OpticalFormSheet = lazy(() =>
  import('./OpticalFormSheet').then((m) => ({ default: m.OpticalFormSheet })),
);

interface ExamPreviewProps {
  draft: ExamDraft;
  printMode: PrintMode;
  onChangePrintMode: (mode: PrintMode) => void;
  onUpdateLayout: (patch: Partial<ExamLayout>) => void;
  onChangeShuffleMode: (mode: ShuffleMode) => void;
  onChangeSeed: (seed: number) => void;
  onReshuffleSeed: () => void;
}

const PRINT_MODES: Array<{ id: PrintMode; label: string }> = [
  { id: 'exam-a', label: 'A Grubu' },
  { id: 'exam-b', label: 'B Grubu' },
  { id: 'exam-ab', label: 'A + B Ardışık' },
  { id: 'answer-key', label: 'Anahtar & Rubrik' },
  { id: 'optical-form', label: 'Optik Form' },
];

export function ExamPreview({
  draft,
  printMode,
  onChangePrintMode,
  onUpdateLayout,
  onChangeShuffleMode,
  onChangeSeed,
  onReshuffleSeed,
}: ExamPreviewProps) {
  const groupA = useMemo(
    () => buildExamGroup(draft.questions, 'A', draft.shuffleSeed, draft.shuffleMode),
    [draft.questions, draft.shuffleSeed, draft.shuffleMode],
  );

  const groupB = useMemo(
    () => buildExamGroup(draft.questions, 'B', draft.shuffleSeed, draft.shuffleMode),
    [draft.questions, draft.shuffleSeed, draft.shuffleMode],
  );

  return (
    <section className="preview-pane" aria-label="A4 baskı önizleme">
      <div className="preview-toolbar no-print">
        <div className="toolbar-group">
          <div className="segmented" role="group" aria-label="Baskı modu">
            {PRINT_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={printMode === m.id}
                onClick={() => onChangePrintMode(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="toolbar-group">
          {(printMode === 'exam-a' || printMode === 'exam-b' || printMode === 'exam-ab') && (
            <>
              <div className="segmented" role="group" aria-label="Sütun düzeni">
                <button
                  type="button"
                  aria-pressed={draft.layout.columns === 1}
                  onClick={() => onUpdateLayout({ columns: 1 })}
                >
                  Tek Sütun
                </button>
                <button
                  type="button"
                  aria-pressed={draft.layout.columns === 2}
                  onClick={() => onUpdateLayout({ columns: 2 })}
                >
                  İki Sütun
                </button>
              </div>

              <div className="segmented" role="group" aria-label="Yazı tipi">
                <button
                  type="button"
                  aria-pressed={draft.layout.fontFamily === 'serif'}
                  onClick={() => onUpdateLayout({ fontFamily: 'serif' })}
                >
                  Serif
                </button>
                <button
                  type="button"
                  aria-pressed={draft.layout.fontFamily === 'sans'}
                  onClick={() => onUpdateLayout({ fontFamily: 'sans' })}
                >
                  Sans
                </button>
              </div>
            </>
          )}

          {printMode === 'optical-form' && (
            <>
              <div className="segmented" role="group" aria-label="Optik şık sayısı">
                <button
                  type="button"
                  aria-pressed={draft.layout.opticalOptionCount === 4}
                  onClick={() => onUpdateLayout({ opticalOptionCount: 4 })}
                >
                  A-D (4)
                </button>
                <button
                  type="button"
                  aria-pressed={draft.layout.opticalOptionCount === 5}
                  onClick={() => onUpdateLayout({ opticalOptionCount: 5 })}
                >
                  A-E (5)
                </button>
              </div>

              <label htmlFor="opt-q-count" className="sr-only">Optik soru adedi</label>
              <select
                id="opt-q-count"
                className="select select-inline"
                value={String(draft.layout.opticalQuestionCount)}
                onChange={(e) => {
                  const val = e.target.value;
                  onUpdateLayout({
                    opticalQuestionCount: val === 'auto' ? 'auto' : Number(val),
                  });
                }}
              >
                <option value="auto">Otomatik soru</option>
                <option value="10">10 soru</option>
                <option value="20">20 soru</option>
                <option value="30">30 soru</option>
                <option value="40">40 soru</option>
              </select>
            </>
          )}

          {(printMode === 'exam-b' || printMode === 'exam-ab' || printMode === 'answer-key') && (
            <>
              <label htmlFor="shuffle-mode-select" className="sr-only">B Grubu karıştırma kuralı</label>
              <select
                id="shuffle-mode-select"
                className="select select-inline"
                value={draft.shuffleMode}
                onChange={(e) => onChangeShuffleMode(e.target.value as ShuffleMode)}
                aria-label="B Grubu karıştırma kuralı"
              >
                <option value="questions-and-options">B: Soru + Şık Karıştır</option>
                <option value="options-only">B: Yalnızca Şıkları Karıştır</option>
              </select>

              <label htmlFor="seed-input" className="sr-only">Karıştırma tohum kodu</label>
              <input
                id="seed-input"
                name="shuffle-seed"
                className="input tabular-nums"
                type="number"
                inputMode="numeric"
                style={{ width: '96px' }}
                value={draft.shuffleSeed}
                onChange={(e) => onChangeSeed(Number(e.target.value) || 2026)}
                title="Deterministik A/B karıştırma kodu (Seed)"
              />

              <button type="button" className="btn btn-sm" onClick={onReshuffleSeed}>
                <IconShuffle />
                <span>Yeniden Karıştır</span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="preview-scroll">
        {printMode === 'exam-a' && <ExamSheet draft={draft} renderedGroup={groupA} />}
        {printMode === 'exam-b' && <ExamSheet draft={draft} renderedGroup={groupB} />}
        {printMode === 'exam-ab' && (
          <>
            <ExamSheet draft={draft} renderedGroup={groupA} />
            <ExamSheet draft={draft} renderedGroup={groupB} pageBreakBefore />
          </>
        )}
        <Suspense fallback={<div className="notice-box">Önizleme hazırlanıyor…</div>}>
          {printMode === 'answer-key' && <AnswerKeySheet draft={draft} />}
          {printMode === 'optical-form' && <OpticalFormSheet draft={draft} />}
        </Suspense>
      </div>
    </section>
  );
}
