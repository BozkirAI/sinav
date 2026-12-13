import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  A4SheetPage,
  AppSettings,
  BackupPayload,
  ExamDraft,
  ExamHeader,
  ExamLayout,
  PrintMode,
  Question,
  QuestionType,
  ShuffleMode,
  ThemeId,
} from '../domain/types';
import {
  cloneQuestionWithNewId,
  createEmptyQuestion,
  createId,
  getScoreStatus,
} from '../domain/scoring';
import { generateNextSeed, normalizeSeed } from '../domain/shuffle';
import {
  loadA4Sheets,
  loadActiveDraftId,
  loadAllDrafts,
  loadQuestionBank,
  persistA4Sheets,
  persistAllDrafts,
  persistQuestionBank,
  saveActiveDraftId,
} from '../storage/db';
import { createMath9Template } from '../templates/defaultTemplate';
import { TopBar } from './TopBar';
import { HeaderEditor } from './HeaderEditor';
import { QuestionCard } from './QuestionCard';
import { ExamPreview } from './ExamPreview';
import { useWheelScroll } from '../hooks/useWheelScroll';
import type { BuiltinTemplateId } from './BackupModal';

const QuickImportModal = lazy(() =>
  import('./QuickImportModal').then((m) => ({ default: m.QuickImportModal })),
);
const QuestionBankModal = lazy(() =>
  import('./QuestionBankModal').then((m) => ({ default: m.QuestionBankModal })),
);
const BackupModal = lazy(() =>
  import('./BackupModal').then((m) => ({ default: m.BackupModal })),
);
const AiAssistantModal = lazy(() =>
  import('./AiAssistantModal').then((m) => ({ default: m.AiAssistantModal })),
);
const A4CanvasWorkspace = lazy(() =>
  import('./A4CanvasWorkspace').then((m) => ({ default: m.A4CanvasWorkspace })),
);

type ActiveModal = null | 'import' | 'bank' | 'ai' | 'backup';

interface ToastState {
  message: string;
  undo?: () => void;
}

interface StudioWorkspaceProps {
  settings: AppSettings;
  requestedTemplate?: BuiltinTemplateId | null;
  onConsumedTemplate: () => void;
  onGoLanding: () => void;
  onChangeTheme: (theme: ThemeId) => void;
  onToggleLowRam: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

function createBlankDraft(): ExamDraft {
  return {
    id: createId('draft'),
    updatedAt: Date.now(),
    shuffleSeed: Math.floor(100000 + Math.random() * 800000),
    shuffleMode: 'questions-and-options',
    layout: {
      columns: 2,
      fontFamily: 'serif',
      opticalOptionCount: 4,
      opticalQuestionCount: 'auto',
    },
    header: {
      schoolName: 'Atatürk Anadolu Lisesi',
      academicYear: '2026-2027',
      examTitle: '1. Dönem 1. Yazılı Sınavı',
      subject: 'Yeni Ders',
      grade: 9,
      date: new Date().toISOString().slice(0, 10),
      durationMinutes: 40,
      teacherName: '',
      showStudentBox: true,
      instructions: 'Her sorunun puan değeri yanında belirtilmiştir.',
    },
    questions: [createEmptyQuestion('multiple-choice'), createEmptyQuestion('open-ended')],
  };
}

export function StudioWorkspace({
  settings,
  requestedTemplate,
  onConsumedTemplate,
  onGoLanding,
  onChangeTheme,
  onToggleLowRam,
  onUpdateSettings,
}: StudioWorkspaceProps) {
  const initialTemplate = useMemo(() => createMath9Template(), []);

  const [drafts, setDrafts] = useState<ExamDraft[]>([initialTemplate]);
  const [activeDraftId, setActiveDraftId] = useState<string>(initialTemplate.id);
  const [questionBank, setQuestionBank] = useState<Question[]>([]);
  const [printMode, setPrintMode] = useState<PrintMode>('exam-a');
  const [mobilePane, setMobilePane] = useState<'editor' | 'preview'>('editor');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [workspaceMode, setWorkspaceMode] = useState<'exam' | 'a4-canvas'>('exam');
  const [a4Pages, setA4Pages] = useState<A4SheetPage[]>([]);

  const toastTimerRef = useRef<number | null>(null);
  const editorPaneRef = useRef<HTMLDivElement>(null);
  useWheelScroll(editorPaneRef);

  const showToast = useCallback((message: string, undo?: () => void) => {
    setToast({ message, undo });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    // Per better-accessibility (WCAG 2.2.2): toasts carrying an action stay until dismissed or acted on
    if (!undo) {
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, 3400);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const [savedDrafts, savedBank, savedA4] = await Promise.all([
        loadAllDrafts(),
        loadQuestionBank(),
        loadA4Sheets(),
      ]);
      if (!active) return;

      if (savedDrafts.length > 0) {
        setDrafts(savedDrafts);
        const preferred = loadActiveDraftId();
        const found = savedDrafts.find((d) => d.id === preferred);
        setActiveDraftId(found ? found.id : savedDrafts[0].id);
      }
      if (savedBank.length > 0) {
        setQuestionBank(savedBank);
      }
      if (savedA4.length > 0) {
        setA4Pages(savedA4);
      }
      setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const handle = window.setTimeout(() => {
      void persistAllDrafts(drafts);
      saveActiveDraftId(activeDraftId);
    }, 250);
    return () => window.clearTimeout(handle);
  }, [drafts, activeDraftId, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    void persistQuestionBank(questionBank);
  }, [questionBank, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    const handle = window.setTimeout(() => {
      void persistA4Sheets(a4Pages);
    }, 300);
    return () => window.clearTimeout(handle);
  }, [a4Pages, hydrated]);

  const handleLoadTemplate = useCallback(
    async (templateId: BuiltinTemplateId) => {
      let tpl: ExamDraft;
      if (templateId === 'math9') {
        tpl = createMath9Template();
      } else {
        const mod = await import('../templates/extraTemplates');
        if (templateId === 'open-math9') {
          tpl = mod.createOpenEndedMath9Template();
        } else {
          tpl = templateId === 'physics10' ? mod.createPhysics10Template() : mod.createLiterature11Template();
        }
      }
      const freshDraft: ExamDraft = {
        ...tpl,
        id: createId('draft'),
        updatedAt: Date.now(),
        questions: tpl.questions.map(cloneQuestionWithNewId),
      };
      setDrafts((prev) => [freshDraft, ...prev]);
      setActiveDraftId(freshDraft.id);
      showToast(`${freshDraft.header.grade}. Sınıf ${freshDraft.header.subject} şablonu yüklendi.`);
    },
    [showToast],
  );

  // If user launched Studio directly from a specific Landing Page template card
  useEffect(() => {
    if (!hydrated || !requestedTemplate) return;
    onConsumedTemplate();
    void handleLoadTemplate(requestedTemplate);
  }, [hydrated, requestedTemplate, onConsumedTemplate, handleLoadTemplate]);

  const activeDraft = useMemo(
    () => drafts.find((d) => d.id === activeDraftId) ?? drafts[0],
    [drafts, activeDraftId],
  );

  const allCollapsed =
    activeDraft.questions.length > 0 &&
    activeDraft.questions.every((q) => Boolean(collapsedIds[q.id]));

  const toggleAllCollapsed = () => {
    if (allCollapsed) {
      setCollapsedIds({});
    } else {
      const next: Record<string, boolean> = {};
      for (const q of activeDraft.questions) next[q.id] = true;
      setCollapsedIds(next);
    }
  };

  const scoreStatus = useMemo(
    () => getScoreStatus(activeDraft.questions),
    [activeDraft.questions],
  );

  const updateActiveDraft = useCallback(
    (updater: (draft: ExamDraft) => ExamDraft) => {
      setDrafts((prev) =>
        prev.map((d) =>
          d.id === activeDraft.id ? { ...updater(d), updatedAt: Date.now() } : d,
        ),
      );
    },
    [activeDraft.id],
  );

  const handleUpdateHeader = useCallback(
    (patch: Partial<ExamHeader>) => {
      updateActiveDraft((d) => ({ ...d, header: { ...d.header, ...patch } }));
    },
    [updateActiveDraft],
  );

  const handleUpdateLayout = useCallback(
    (patch: Partial<ExamLayout>) => {
      updateActiveDraft((d) => ({ ...d, layout: { ...d.layout, ...patch } }));
    },
    [updateActiveDraft],
  );

  const handleAddQuestion = (type: QuestionType) => {
    updateActiveDraft((d) => ({
      ...d,
      questions: [...d.questions, createEmptyQuestion(type)],
    }));
  };

  const handleUpdateQuestion = (index: number, updated: Question) => {
    updateActiveDraft((d) => {
      const next = [...d.questions];
      next[index] = updated;
      return { ...d, questions: next };
    });
  };

  const handleMoveQuestion = (index: number, direction: -1 | 1) => {
    updateActiveDraft((d) => {
      const target = index + direction;
      if (target < 0 || target >= d.questions.length) return d;
      const next = [...d.questions];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return { ...d, questions: next };
    });
  };

  const handleReorderQuestions = (fromIndex: number, toIndex: number) => {
    updateActiveDraft((d) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= d.questions.length ||
        toIndex >= d.questions.length ||
        fromIndex === toIndex
      ) {
        return d;
      }
      const next = [...d.questions];
      const [item] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, item);
      return { ...d, questions: next };
    });
  };

  const handleDuplicateQuestion = (index: number) => {
    updateActiveDraft((d) => {
      const copy = cloneQuestionWithNewId(d.questions[index]);
      const next = [...d.questions];
      next.splice(index + 1, 0, copy);
      return { ...d, questions: next };
    });
    showToast('Soru çoğaltıldı.');
  };

  const handleDeleteQuestion = (index: number) => {
    const removed = activeDraft.questions[index];
    const draftId = activeDraft.id;
    updateActiveDraft((d) => ({
      ...d,
      questions: d.questions.filter((_, i) => i !== index),
    }));
    showToast('Soru silindi.', () => {
      setDrafts((prev) =>
        prev.map((d) => {
          if (d.id !== draftId) return d;
          const restored = [...d.questions];
          restored.splice(Math.min(index, restored.length), 0, removed);
          return { ...d, questions: restored, updatedAt: Date.now() };
        }),
      );
      setToast(null);
    });
  };

  const handleSaveToBank = (question: Question) => {
    const copy = cloneQuestionWithNewId(question);
    setQuestionBank((prev) => [copy, ...prev]);
    showToast('Soru kişisel havuzunuza kaydedildi.');
  };

  const handleAppendQuestions = (incoming: Question[]) => {
    if (incoming.length === 0) return;
    updateActiveDraft((d) => ({
      ...d,
      questions: [...d.questions, ...incoming.map(cloneQuestionWithNewId)],
    }));
    showToast(`${incoming.length} soru sınava eklendi.`);
  };

  const handleCreateBlankDraft = () => {
    const fresh = createBlankDraft();
    setDrafts((prev) => [fresh, ...prev]);
    setActiveDraftId(fresh.id);
    showToast('Yeni boş yazılı taslağı oluşturuldu.');
  };

  const handleDeleteDraft = (id: string) => {
    setDrafts((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((d) => d.id !== id);
      if (activeDraftId === id && next[0]) {
        setActiveDraftId(next[0].id);
      }
      return next;
    });
    showToast('Taslak silindi.');
  };

  const handleDownloadBackup = async () => {
    const { createBackupPayload, serializeBackup } = await import('../domain/backup');
    const payload = createBackupPayload(drafts, questionBank, activeDraft.id);
    const json = serializeBackup(payload);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bozkiredu-sinav-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('JSON yedek dosyası indirildi.');
  };

  const handleRestoreBackup = (payload: BackupPayload, mode: 'merge' | 'replace') => {
    if (mode === 'replace') {
      const nextDrafts = payload.drafts.length > 0 ? payload.drafts : [createMath9Template()];
      setDrafts(nextDrafts);
      setActiveDraftId(
        nextDrafts.find((d) => d.id === payload.activeDraftId)?.id ?? nextDrafts[0].id,
      );
      setQuestionBank(payload.questionBank);
    } else {
      setDrafts((prev) => {
        const existingIds = new Set(prev.map((d) => d.id));
        const incoming = payload.drafts.map((d) =>
          existingIds.has(d.id) ? { ...d, id: createId('draft') } : d,
        );
        return [...incoming, ...prev];
      });
      setQuestionBank((prev) => {
        const existingIds = new Set(prev.map((q) => q.id));
        const incoming = payload.questionBank.map((q) =>
          existingIds.has(q.id) ? cloneQuestionWithNewId(q) : q,
        );
        return [...incoming, ...prev];
      });
    }
    showToast('Yedek dosyası içe aktarıldı.');
  };

  return (
    <div className="app-shell">
      <a className="skip-link" href="#editor-main">
        Sınav düzenleyiciye atla
      </a>

      <TopBar
        drafts={drafts}
        activeDraftId={activeDraft.id}
        scoreStatus={scoreStatus}
        settings={settings}
        bankCount={questionBank.length}
        workspaceMode={workspaceMode}
        onToggleWorkspaceMode={() =>
          setWorkspaceMode((prev) => (prev === 'exam' ? 'a4-canvas' : 'exam'))
        }
        onGoLanding={onGoLanding}
        onSelectDraft={setActiveDraftId}
        onOpenImport={() => setActiveModal('import')}
        onOpenBank={() => setActiveModal('bank')}
        onOpenAi={() => setActiveModal('ai')}
        onOpenBackup={() => setActiveModal('backup')}
        onPrint={() => window.print()}
        onChangeTheme={onChangeTheme}
        onToggleLowRam={onToggleLowRam}
      />

      {workspaceMode === 'a4-canvas' ? (
        <Suspense
          fallback={
            <div className="notice-box" style={{ margin: '24px' }}>
              A4 Kâğıt Düzenleyici yükleniyor...
            </div>
          }
        >
          <A4CanvasWorkspace
            pages={a4Pages}
            onChangePages={setA4Pages}
            onPrint={() => window.print()}
            onNotify={(msg) => showToast(msg)}
          />
        </Suspense>
      ) : (
        <>
      <div className="mobile-pane-tabs no-print" role="tablist" aria-label="Görünüm seçimi">
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === 'editor'}
          className={`btn${mobilePane === 'editor' ? ' btn-primary' : ''}`}
          onClick={() => setMobilePane('editor')}
        >
          Düzenle ({activeDraft.questions.length} soru)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === 'preview'}
          className={`btn${mobilePane === 'preview' ? ' btn-primary' : ''}`}
          onClick={() => setMobilePane('preview')}
        >
          A4 Önizleme ve Baskı
        </button>
      </div>

      <main id="editor-main" className="workspace" data-mobile-pane={mobilePane} tabIndex={-1}>
        <div ref={editorPaneRef} className="editor-pane">
          <HeaderEditor header={activeDraft.header} onChange={handleUpdateHeader} />

          <section className="section-block" aria-labelledby="questions-section-heading">
            <div className="section-head">
              <h2 id="questions-section-heading" className="section-title tabular-nums">
                Sorular ({activeDraft.questions.length} adet · {scoreStatus.total} puan)
              </h2>
              {activeDraft.questions.length > 1 && (
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={toggleAllCollapsed}
                >
                  {allCollapsed ? 'Tümünü Aç' : 'Tümünü Daralt'}
                </button>
              )}
            </div>

            <p className="helper-text" style={{ marginBlockEnd: '10px' }}>
              {scoreStatus.detailLabel}
            </p>

            <div className="add-question-bar" role="group" aria-label="Yeni soru ekle">
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => handleAddQuestion('open-ended')}
              >
                + Açık Uçlu (Boş Alan + Rubrik)
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => handleAddQuestion('multiple-choice')}
              >
                + Çoktan Seçmeli
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => handleAddQuestion('true-false')}
              >
                + Doğru / Yanlış
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => handleAddQuestion('fill-blank')}
              >
                + Boşluk Doldurma
              </button>
            </div>
          </section>

          {activeDraft.questions.length === 0 ? (
            <div className="notice-box" role="status">
              Bu sınavda henüz soru yok. Yukarıdaki düğmelerden yeni soru ekleyin, Hızlı İçe Aktar ile metin yapıştırın veya Şablon / Yedek menüsünden hazır 100 puanlık yazılı yükleyin.
            </div>
          ) : (
            <ol className="question-list">
              {activeDraft.questions.map((question, idx) => (
                <QuestionCard
                  key={question.id}
                  question={question}
                  index={idx}
                  total={activeDraft.questions.length}
                  onUpdate={(updated) => handleUpdateQuestion(idx, updated)}
                  onMove={(dir) => handleMoveQuestion(idx, dir)}
                  onReorder={handleReorderQuestions}
                  onDuplicate={() => handleDuplicateQuestion(idx)}
                  onSaveToBank={() => handleSaveToBank(question)}
                  onDelete={() => handleDeleteQuestion(idx)}
                  isDragging={dragIndex === idx}
                  isDragOver={dragOverIndex === idx && dragIndex !== idx}
                  onDragStartIndex={setDragIndex}
                  onDragOverIndex={setDragOverIndex}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  collapsed={Boolean(collapsedIds[question.id])}
                  onToggleCollapse={() =>
                    setCollapsedIds((prev) => ({
                      ...prev,
                      [question.id]: !prev[question.id],
                    }))
                  }
                />
              ))}
            </ol>
          )}

          <footer className="studio-footer">
            <div className="footer-brand-row">
              <img
                src="/bozkiredu-wordmark.png"
                alt="BozkırEdu"
                width={85}
                height={14}
                className="brand-wordmark brand-wordmark-sm"
                loading="lazy"
                decoding="async"
              />
              <span>Sınav Stüdyosu · <span translate="no">sinav.bozkiredu.org</span></span>
            </div>
            <span>
              Geliştirici: Deniz Çınar Güven (<span translate="no">BozkırAI / BozkırEdu</span>) · MIT Lisansı · %100 ücretsiz, reklamsız ve çevrimdışı.
            </span>
          </footer>
        </div>

        <ExamPreview
          draft={activeDraft}
          printMode={printMode}
          onChangePrintMode={setPrintMode}
          onUpdateLayout={handleUpdateLayout}
          onChangeShuffleMode={(mode: ShuffleMode) =>
            updateActiveDraft((d) => ({ ...d, shuffleMode: mode }))
          }
          onChangeSeed={(seed: number) =>
            updateActiveDraft((d) => ({ ...d, shuffleSeed: normalizeSeed(seed) }))
          }
          onReshuffleSeed={() =>
            updateActiveDraft((d) => ({
              ...d,
              shuffleSeed: generateNextSeed(d.shuffleSeed),
            }))
          }
        />
      </main>
        </>
      )}

      <Suspense fallback={null}>
        {activeModal === 'import' && (
          <QuickImportModal
            onClose={() => setActiveModal(null)}
            onImport={handleAppendQuestions}
          />
        )}

        {activeModal === 'bank' && (
          <QuestionBankModal
            bank={questionBank}
            onClose={() => setActiveModal(null)}
            onAddToExam={(q) => handleAppendQuestions([q])}
            onDeleteFromBank={(id) => {
              setQuestionBank((prev) => prev.filter((q) => q.id !== id));
              showToast('Soru havuzdan kaldırıldı.');
            }}
          />
        )}

        {activeModal === 'backup' && (
          <BackupModal
            drafts={drafts}
            activeDraftId={activeDraft.id}
            onClose={() => setActiveModal(null)}
            onLoadTemplate={(tplId) => void handleLoadTemplate(tplId)}
            onCreateBlankDraft={handleCreateBlankDraft}
            onDeleteDraft={handleDeleteDraft}
            onDownloadBackup={() => void handleDownloadBackup()}
            onRestoreBackup={handleRestoreBackup}
          />
        )}

        {activeModal === 'ai' && (
          <AiAssistantModal
            header={activeDraft.header}
            settings={settings}
            onUpdateSettings={onUpdateSettings}
            onAddQuestions={handleAppendQuestions}
            onClose={() => setActiveModal(null)}
          />
        )}
      </Suspense>

      {/* Permanent polite live region mounted from start (better-accessibility WCAG 4.1.3) */}
      <div className="toast-region no-print" role="status" aria-live="polite" aria-atomic="true">
        {toast && (
          <div className="toast-item">
            <span>{toast.message}</span>
            {toast.undo && (
              <div className="toast-actions">
                <button type="button" className="btn btn-sm" onClick={toast.undo}>
                  Geri Al
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={() => setToast(null)}
                  aria-label="Bildirimi kapat"
                >
                  Kapat
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
