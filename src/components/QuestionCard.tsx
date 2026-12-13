import { useRef, useState } from 'react';
import type { AnswerSpaceStyle, Question, QuestionImagePosition, RubricItem } from '../domain/types';
import { createId, OPTION_LETTERS, QUESTION_TYPE_LABELS } from '../domain/scoring';
import { compressImageToDataUrl, extractClipboardImage } from '../domain/imageUtils';

const ANSWER_SPACE_OPTIONS: Array<{ id: AnswerSpaceStyle; label: string }> = [
  { id: 'blank', label: 'Boş Alan' },
  { id: 'box', label: 'Kutulu' },
  { id: 'lines', label: 'Çizgili' },
  { id: 'grid', label: 'Kareli' },
];

const ANSWER_HEIGHT_PRESETS = [
  { mm: 25, label: 'Küçük (25 mm)' },
  { mm: 45, label: 'Orta (45 mm)' },
  { mm: 75, label: 'Büyük (75 mm)' },
  { mm: 110, label: 'Geniş (110 mm)' },
];

const IMAGE_POSITIONS: Array<{ id: QuestionImagePosition; label: string }> = [
  { id: 'above', label: 'Üstte' },
  { id: 'below', label: 'Altta' },
  { id: 'right', label: 'Sağda' },
];

interface QuestionCardProps {
  question: Question;
  index: number;
  total: number;
  onUpdate: (updated: Question) => void;
  onMove: (direction: -1 | 1) => void;
  onReorder?: (fromIndex: number, toIndex: number) => void;
  onDuplicate: () => void;
  onSaveToBank: () => void;
  onDelete: () => void;
  isDragging?: boolean;
  isDragOver?: boolean;
  onDragStartIndex?: (index: number) => void;
  onDragOverIndex?: (index: number) => void;
  onDragEnd?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function QuestionCard({
  question,
  index,
  total,
  onUpdate,
  onMove,
  onReorder,
  onDuplicate,
  onSaveToBank,
  onDelete,
  isDragging = false,
  isDragOver = false,
  onDragStartIndex,
  onDragOverIndex,
  onDragEnd,
  collapsed = false,
  onToggleCollapse,
}: QuestionCardProps) {
  const num = index + 1;
  const imgInputRef = useRef<HTMLInputElement>(null);
  const [imgError, setImgError] = useState('');

  const attachImageBlob = async (blob: Blob) => {
    setImgError('');
    try {
      const dataUrl = await compressImageToDataUrl(blob, { maxDim: 1100, quality: 0.84 });
      onUpdate({
        ...question,
        imageDataUrl: dataUrl,
        imagePosition: question.imagePosition ?? 'below',
        imageWidthPct: question.imageWidthPct ?? 70,
      });
    } catch (err) {
      setImgError(err instanceof Error ? err.message : 'Görsel eklenemedi.');
    } finally {
      if (imgInputRef.current) imgInputRef.current.value = '';
    }
  };

  const updateOption = (optIndex: number, value: string) => {
    const next = [...(question.options ?? ['', '', '', ''])];
    next[optIndex] = value;
    onUpdate({ ...question, options: next });
  };

  const toggleOptionCount = (target: 4 | 5) => {
    const current = [...(question.options ?? ['', '', '', ''])];
    if (target === 5 && current.length < 5) {
      current.push('');
      onUpdate({ ...question, options: current });
    } else if (target === 4 && current.length > 4) {
      const trimmed = current.slice(0, 4);
      const nextCorrect = Math.min(question.correctOptionIndex ?? 0, 3);
      onUpdate({ ...question, options: trimmed, correctOptionIndex: nextCorrect });
    }
  };

  const updateRubricItem = (rubricId: string, patch: Partial<RubricItem>) => {
    const next = (question.rubric ?? []).map((item) =>
      item.id === rubricId ? { ...item, ...patch } : item,
    );
    onUpdate({ ...question, rubric: next });
  };

  const addRubricItem = () => {
    const next = [
      ...(question.rubric ?? []),
      { id: createId('rub'), criterion: '', points: 5 },
    ];
    onUpdate({ ...question, rubric: next });
  };

  const removeRubricItem = (rubricId: string) => {
    const next = (question.rubric ?? []).filter((item) => item.id !== rubricId);
    onUpdate({ ...question, rubric: next });
  };

  return (
    <li
      className={`q-card${isDragging ? ' is-dragging' : ''}${isDragOver ? ' is-drag-over' : ''}`}
      draggable={Boolean(onReorder)}
      onDragStart={(e) => {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') {
          e.preventDefault();
          return;
        }
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(index));
        onDragStartIndex?.(index);
      }}
      onDragOver={(e) => {
        if (!onReorder) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        onDragOverIndex?.(index);
      }}
      onDrop={(e) => {
        if (!onReorder) return;
        e.preventDefault();
        const fromRaw = e.dataTransfer.getData('text/plain');
        const fromIdx = Number(fromRaw);
        if (Number.isInteger(fromIdx) && fromIdx !== index) {
          onReorder(fromIdx, index);
        }
        onDragEnd?.();
      }}
      onDragEnd={() => onDragEnd?.()}
    >
      <div className="q-card-head">
        <div className="q-badge-group q-drag-handle" title="Sırayı değiştirmek için sürükleyin veya Yukarı/Aşağı düğmelerini kullanın">
          <span aria-hidden="true" style={{ fontSize: '0.75rem', opacity: 0.6, letterSpacing: '-1px' }}>⋮⋮</span>
          <span className="q-num tabular-nums">S{num}</span>
          <span className="q-type-tag">{QUESTION_TYPE_LABELS[question.type]}</span>
        </div>

        <div className="q-actions">
          {onToggleCollapse && (
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={onToggleCollapse}
              aria-expanded={!collapsed}
              aria-label={`${num}. soruyu ${collapsed ? 'genişlet' : 'daralt'}`}
            >
              {collapsed ? 'Aç' : 'Daralt'}
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label={`${num}. soruyu yukarı taşı`}
            title="Yukarı taşı"
          >
            Yukarı
          </button>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => onMove(1)}
            disabled={index === total - 1}
            aria-label={`${num}. soruyu aşağı taşı`}
            title="Aşağı taşı"
          >
            Aşağı
          </button>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={onDuplicate}
            aria-label={`${num}. soruyu çoğalt`}
          >
            Çoğalt
          </button>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={onSaveToBank}
            aria-label={`${num}. soruyu havuza kaydet`}
          >
            Havuza Ekle
          </button>
          <button
            type="button"
            className="btn btn-sm btn-danger"
            onClick={onDelete}
            aria-label={`${num}. soruyu sil`}
          >
            Sil
          </button>
        </div>
      </div>

      {collapsed ? (
        <p className="helper-text" style={{ margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          <strong>({question.points}p)</strong> {question.text || '(Soru metni boş)'}
        </p>
      ) : (
        <>
      <div className="q-meta-row">
        <div className="field">
          <label htmlFor={`q-pts-${question.id}`} className="field-label">Puan</label>
          <input
            id={`q-pts-${question.id}`}
            className="input"
            type="number"
            min={1}
            max={100}
            value={question.points}
            onChange={(e) => onUpdate({ ...question, points: Math.max(0, Number(e.target.value) || 0) })}
          />
        </div>
        <div className="field">
          <label htmlFor={`q-out-${question.id}`} className="field-label">Kazanım Kodu (isteğe bağlı)</label>
          <input
            id={`q-out-${question.id}`}
            name={`outcome-${question.id}`}
            className="input"
            type="text"
            spellCheck={false}
            autoComplete="off"
            value={question.outcomeCode ?? ''}
            onChange={(e) => onUpdate({ ...question, outcomeCode: e.target.value })}
            placeholder="MAT.9.1.2"
          />
        </div>
      </div>

      <div className="field">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
          <label htmlFor={`q-text-${question.id}`} className="field-label">Soru Metni</label>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => imgInputRef.current?.click()}
            title="Fotoğraf, şekil veya grafik yükle (metin kutusuna Ctrl+V ile de yapıştırabilirsiniz)"
          >
            {question.imageDataUrl ? 'Görseli Değiştir' : '+ Fotoğraf / Şekil Ekle'}
          </button>
          <input
            ref={imgInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label={`${num}. soru için fotoğraf veya şekil seç`}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void attachImageBlob(f);
            }}
          />
        </div>
        <textarea
          id={`q-text-${question.id}`}
          className="textarea"
          value={question.text}
          onChange={(e) => onUpdate({ ...question, text: e.target.value })}
          onPaste={(e) => {
            const pastedImage = extractClipboardImage(e);
            if (pastedImage) {
              e.preventDefault();
              void attachImageBlob(pastedImage);
            }
          }}
          placeholder="Soru metnini buraya yazın… (Panodaki ekran görüntüsünü Ctrl+V ile doğrudan ekleyebilirsiniz)"
        />
        {imgError && (
          <div className="notice-box err" role="alert">
            {imgError}
          </div>
        )}
      </div>

      {question.imageDataUrl && (
        <div className="q-image-editor">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <img
                src={question.imageDataUrl}
                alt={question.imageCaption || `${num}. soru görseli`}
                className="q-image-thumb"
              />
              <div className="segmented" role="group" aria-label={`${num}. soru görsel konumu`}>
                {IMAGE_POSITIONS.map((pos) => (
                  <button
                    key={pos.id}
                    type="button"
                    aria-pressed={(question.imagePosition ?? 'below') === pos.id}
                    onClick={() => onUpdate({ ...question, imagePosition: pos.id })}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() =>
                onUpdate({
                  ...question,
                  imageDataUrl: undefined,
                  imageCaption: undefined,
                })
              }
            >
              Görseli Kaldır
            </button>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor={`q-imgw-${question.id}`} className="field-label tabular-nums">
                Görsel Genişliği: %{question.imageWidthPct ?? 70}
              </label>
              <input
                id={`q-imgw-${question.id}`}
                type="range"
                min={25}
                max={100}
                step={5}
                value={question.imageWidthPct ?? 70}
                onChange={(e) =>
                  onUpdate({
                    ...question,
                    imageWidthPct: Math.min(100, Math.max(25, Number(e.target.value) || 70)),
                  })
                }
              />
            </div>

            <div className="field">
              <label htmlFor={`q-imgcap-${question.id}`} className="field-label">
                Görsel Altyazısı (isteğe bağlı)
              </label>
              <input
                id={`q-imgcap-${question.id}`}
                className="input"
                type="text"
                value={question.imageCaption ?? ''}
                onChange={(e) => onUpdate({ ...question, imageCaption: e.target.value })}
                placeholder="Örn. Şekil 1: Elektrik devresi"
              />
            </div>
          </div>
        </div>
      )}

      {question.type === 'multiple-choice' && (
        <div className="options-editor">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <span className="field-label">Şıklar (doğru şıkkı harfe tıklayarak seçin)</span>
            <div className="segmented" role="group" aria-label={`${num}. soru şık sayısı`}>
              <button
                type="button"
                aria-pressed={(question.options?.length ?? 4) === 4}
                onClick={() => toggleOptionCount(4)}
              >
                4 Şık
              </button>
              <button
                type="button"
                aria-pressed={(question.options?.length ?? 4) === 5}
                onClick={() => toggleOptionCount(5)}
              >
                5 Şık
              </button>
            </div>
          </div>

          {(question.options ?? ['', '', '', '']).map((opt, optIdx) => {
            const letter = OPTION_LETTERS[optIdx];
            const isCorrect = (question.correctOptionIndex ?? 0) === optIdx;
            return (
              <div key={letter} className="option-row">
                <button
                  type="button"
                  className={`option-letter-btn${isCorrect ? ' is-correct' : ''}`}
                  aria-pressed={isCorrect}
                  aria-label={`${num}. soru için ${letter} şıkkını doğru cevap yap`}
                  title={isCorrect ? 'Doğru cevap' : 'Doğru cevap olarak işaretle'}
                  onClick={() => onUpdate({ ...question, correctOptionIndex: optIdx })}
                >
                  {letter}
                </button>
                <input
                  className="input"
                  type="text"
                  aria-label={`${num}. soru ${letter} şıkkı`}
                  value={opt}
                  onChange={(e) => updateOption(optIdx, e.target.value)}
                  placeholder={`${letter} şıkkı metni`}
                />
              </div>
            );
          })}
        </div>
      )}

      {question.type === 'true-false' && (
        <div className="field">
          <span className="field-label">Doğru Yanıt</span>
          <div className="segmented" role="group" aria-label={`${num}. soru doğru yanlış yanıtı`}>
            <button
              type="button"
              aria-pressed={question.correctBoolean !== false}
              onClick={() => onUpdate({ ...question, correctBoolean: true })}
            >
              Doğru (D)
            </button>
            <button
              type="button"
              aria-pressed={question.correctBoolean === false}
              onClick={() => onUpdate({ ...question, correctBoolean: false })}
            >
              Yanlış (Y)
            </button>
          </div>
        </div>
      )}

      {question.type === 'fill-blank' && (
        <div className="field">
          <label htmlFor={`q-blank-${question.id}`} className="field-label">Boşluğa Gelecek Doğru İfade</label>
          <input
            id={`q-blank-${question.id}`}
            className="input"
            type="text"
            value={question.blankAnswer ?? ''}
            onChange={(e) => onUpdate({ ...question, blankAnswer: e.target.value })}
            placeholder="Örn. mutlak değeri"
          />
        </div>
      )}

      {question.type === 'open-ended' && (
        <div className="rubric-editor">
          <div className="field">
            <span className="field-label">Cevap Alanı Stili (Öğrencinin yazma/çizme boşluğu)</span>
            <div className="segmented" role="group" aria-label={`${num}. soru cevap alanı stili`}>
              {ANSWER_SPACE_OPTIONS.map((opt) => {
                const currentStyle = question.answerSpaceStyle ?? 'lines';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={currentStyle === opt.id}
                    onClick={() =>
                      onUpdate({
                        ...question,
                        answerSpaceStyle: opt.id,
                        answerHeightMm: question.answerHeightMm ?? 45,
                      })
                    }
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {(question.answerSpaceStyle ?? 'lines') === 'lines' ? (
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor={`q-lines-${question.id}`} className="field-label">Yazma Çizgisi Sayısı</label>
                <input
                  id={`q-lines-${question.id}`}
                  className="input tabular-nums"
                  type="number"
                  min={2}
                  max={16}
                  value={question.answerLines ?? 4}
                  onChange={(e) =>
                    onUpdate({
                      ...question,
                      answerLines: Math.min(16, Math.max(2, Number(e.target.value) || 4)),
                    })
                  }
                />
              </div>
              <div className="field" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-sm" onClick={addRubricItem}>
                  + Rubrik Ölçütü Ekle
                </button>
              </div>
            </div>
          ) : (
            <div className="field">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <label htmlFor={`q-height-${question.id}`} className="field-label tabular-nums">
                  Cevap Alanı Yüksekliği: {question.answerHeightMm ?? 45} mm
                </label>
                <button type="button" className="btn btn-sm" onClick={addRubricItem}>
                  + Rubrik Ölçütü Ekle
                </button>
              </div>
              <input
                id={`q-height-${question.id}`}
                type="range"
                min={15}
                max={150}
                step={5}
                value={question.answerHeightMm ?? 45}
                onChange={(e) =>
                  onUpdate({
                    ...question,
                    answerHeightMm: Math.min(150, Math.max(15, Number(e.target.value) || 45)),
                  })
                }
              />
              <div className="add-question-bar">
                {ANSWER_HEIGHT_PRESETS.map((preset) => (
                  <button
                    key={preset.mm}
                    type="button"
                    className={`btn btn-sm${(question.answerHeightMm ?? 45) === preset.mm ? ' btn-primary' : ''}`}
                    onClick={() => onUpdate({ ...question, answerHeightMm: preset.mm })}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <span className="field-label tabular-nums">
            Adım Adım Puanlama Rubriği (Rubrik toplamı:{' '}
            {(question.rubric ?? []).reduce((s, r) => s + (Number(r.points) || 0), 0)} / {question.points} puan)
          </span>

          {(question.rubric ?? []).map((item, rIdx) => (
            <div key={item.id} className="rubric-row">
              <input
                className="input"
                type="text"
                aria-label={`${num}. soru ${rIdx + 1}. rubrik ölçütü`}
                value={item.criterion}
                onChange={(e) => updateRubricItem(item.id, { criterion: e.target.value })}
                placeholder="Ölçüt açıklaması"
              />
              <input
                className="input"
                type="number"
                min={0}
                max={100}
                aria-label={`${num}. soru ${rIdx + 1}. rubrik puanı`}
                value={item.points}
                onChange={(e) => updateRubricItem(item.id, { points: Math.max(0, Number(e.target.value) || 0) })}
              />
              <button
                type="button"
                className="btn btn-icon btn-ghost"
                onClick={() => removeRubricItem(item.id)}
                aria-label={`${rIdx + 1}. rubrik ölçütünü kaldır`}
                title="Ölçütü kaldır"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
      <label className="checkbox-row" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
        <input
          type="checkbox"
          checked={Boolean(question.pageBreakBefore)}
          onChange={(e) => onUpdate({ ...question, pageBreakBefore: e.target.checked })}
        />
        <span>Baskıda bu soruyu yeni sayfadan başlat</span>
      </label>
        </>
      )}
    </li>
  );
}
