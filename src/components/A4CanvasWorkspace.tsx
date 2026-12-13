import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  A4OverlayItem,
  A4OverlayKind,
  A4SheetPage,
  AnswerSpaceStyle,
} from '../domain/types';
import { createId } from '../domain/scoring';
import { compressImageToDataUrl, extractClipboardImage } from '../domain/imageUtils';
import { useWheelScroll } from '../hooks/useWheelScroll';
import { IconPrint } from './Icons';

interface A4CanvasWorkspaceProps {
  pages: A4SheetPage[];
  onChangePages: (pages: A4SheetPage[]) => void;
  onPrint: () => void;
  onNotify: (message: string) => void;
}

interface DragSession {
  pageId: string;
  overlayId: string;
  mode: 'move' | 'resize';
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
  sheetRect: DOMRect;
}

const OVERLAY_LABELS: Record<A4OverlayKind, string> = {
  whiteout: 'Beyaz Kapatıcı',
  text: 'Metin Kutusu',
  'answer-space': 'Açık Uçlu Alan',
  image: 'Görsel / Şekil',
};

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function A4CanvasWorkspace({
  pages,
  onChangePages,
  onPrint,
  onNotify,
}: A4CanvasWorkspaceProps) {
  const [activePageId, setActivePageId] = useState<string>(() => pages[0]?.id ?? '');
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [busyMessage, setBusyMessage] = useState('');
  const [mobilePane, setMobilePane] = useState<'editor' | 'preview'>('preview');

  const pageFileInputRef = useRef<HTMLInputElement>(null);
  const bgReplaceInputRef = useRef<HTMLInputElement>(null);
  const overlayImgInputRef = useRef<HTMLInputElement>(null);
  const sheetRefs = useRef<Record<string, HTMLElement | null>>({});
  const editorPaneRef = useRef<HTMLElement>(null);
  const previewScrollRef = useRef<HTMLDivElement>(null);
  useWheelScroll(editorPaneRef);
  useWheelScroll(previewScrollRef);
  const dragRef = useRef<DragSession | null>(null);
  const pagesRef = useRef(pages);
  pagesRef.current = pages;

  const activePage = pages.find((p) => p.id === activePageId) ?? pages[0] ?? null;

  useEffect(() => {
    if (activePage && activePage.id !== activePageId) {
      setActivePageId(activePage.id);
    } else if (!activePage && activePageId) {
      setActivePageId('');
    }
  }, [activePage, activePageId]);

  const selectedOverlay =
    activePage?.overlays.find((o) => o.id === selectedOverlayId) ?? null;

  const updatePage = useCallback(
    (pageId: string, updater: (page: A4SheetPage) => A4SheetPage) => {
      onChangePages(pagesRef.current.map((p) => (p.id === pageId ? updater(p) : p)));
    },
    [onChangePages],
  );

  const updateOverlay = useCallback(
    (pageId: string, overlayId: string, patch: Partial<A4OverlayItem>) => {
      updatePage(pageId, (page) => ({
        ...page,
        overlays: page.overlays.map((o) => (o.id === overlayId ? { ...o, ...patch } : o)),
      }));
    },
    [updatePage],
  );

  const deleteOverlay = useCallback(
    (pageId: string, overlayId: string) => {
      updatePage(pageId, (page) => ({
        ...page,
        overlays: page.overlays.filter((o) => o.id !== overlayId),
      }));
      setSelectedOverlayId((prev) => (prev === overlayId ? null : prev));
    },
    [updatePage],
  );

  // Pointer drag/resize on A4 sheet
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dxPct = ((e.clientX - drag.startX) / drag.sheetRect.width) * 100;
      const dyPct = ((e.clientY - drag.startY) / drag.sheetRect.height) * 100;

      if (drag.mode === 'move') {
        const nextX = round1(clamp(drag.origX + dxPct, 0, 100 - drag.origW));
        const nextY = round1(clamp(drag.origY + dyPct, 0, 100 - drag.origH));
        updateOverlay(drag.pageId, drag.overlayId, { xPct: nextX, yPct: nextY });
      } else {
        const nextW = round1(clamp(drag.origW + dxPct, 4, 100 - drag.origX));
        const nextH = round1(clamp(drag.origH + dyPct, 2.5, 100 - drag.origY));
        updateOverlay(drag.pageId, drag.overlayId, { wPct: nextW, hPct: nextH });
      }
    };

    const onPointerUp = () => {
      dragRef.current = null;
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [updateOverlay]);

  // Keyboard Delete for selected overlay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.key !== 'Delete' && e.key !== 'Backspace') || !activePage || !selectedOverlayId) {
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      e.preventDefault();
      deleteOverlay(activePage.id, selectedOverlayId);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePage, selectedOverlayId, deleteOverlay]);

  const addBlankPage = () => {
    const next: A4SheetPage = {
      id: createId('a4p'),
      title: `Sayfa ${pages.length + 1}`,
      order: pages.length,
      fitMode: 'contain',
      grayscaleScan: false,
      overlays: [],
    };
    onChangePages([...pages, next]);
    setActivePageId(next.id);
    setSelectedOverlayId(null);
    onNotify('Boş A4 sayfası eklendi.');
  };

  const handleUploadPages = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (list.length === 0) {
      onNotify('Lütfen PNG, JPG veya WebP formatında bir A4 görseli seçin.');
      return;
    }
    setBusyMessage('A4 görseli hazırlanıyor...');
    try {
      const created: A4SheetPage[] = [];
      for (let i = 0; i < list.length; i += 1) {
        const dataUrl = await compressImageToDataUrl(list[i], {
          maxDim: 1800,
          quality: 0.88,
          preserveTransparency: false,
        });
        created.push({
          id: createId('a4p'),
          title: `Sayfa ${pages.length + i + 1}`,
          order: pages.length + i,
          backgroundDataUrl: dataUrl,
          fitMode: 'contain',
          grayscaleScan: false,
          overlays: [],
        });
      }
      const next = [...pages, ...created];
      onChangePages(next);
      setActivePageId(created[0].id);
      setSelectedOverlayId(null);
      onNotify(
        created.length === 1
          ? 'A4 kâğıdı eklendi. Artık üzerine kapatıcı, metin veya açık uçlu alan ekleyebilirsiniz.'
          : `${created.length} adet A4 sayfası eklendi.`,
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'A4 görseli eklenemedi.');
    } finally {
      setBusyMessage('');
    }
  };

  const handleReplaceBackground = async (file: File) => {
    if (!activePage) return;
    setBusyMessage('A4 zemini güncelleniyor...');
    try {
      const dataUrl = await compressImageToDataUrl(file, {
        maxDim: 1800,
        quality: 0.88,
        preserveTransparency: false,
      });
      updatePage(activePage.id, (p) => ({ ...p, backgroundDataUrl: dataUrl }));
      onNotify('A4 zemin görseli güncellendi.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Görsel yüklenemedi.');
    } finally {
      setBusyMessage('');
    }
  };

  const addOverlay = (kind: A4OverlayKind, imageDataUrl?: string) => {
    let targetPage = activePage;
    let basePages = pages;

    if (!targetPage) {
      targetPage = {
        id: createId('a4p'),
        title: 'Sayfa 1',
        order: 0,
        fitMode: 'contain',
        grayscaleScan: false,
        overlays: [],
      };
      basePages = [targetPage];
      setActivePageId(targetPage.id);
    }

    const offset = (targetPage.overlays.length % 5) * 3;
    let item: A4OverlayItem;

    if (kind === 'whiteout') {
      item = {
        id: createId('ov'),
        kind: 'whiteout',
        xPct: 12 + offset,
        yPct: 12 + offset,
        wPct: 38,
        hPct: 8,
        bordered: false,
      };
    } else if (kind === 'text') {
      item = {
        id: createId('ov'),
        kind: 'text',
        xPct: 10 + offset,
        yPct: 14 + offset,
        wPct: 50,
        hPct: 9,
        text: 'Yeni metin veya soru başlığı...',
        fontSizePt: 11,
        bold: false,
        align: 'left',
        fontFamily: 'serif',
        background: 'white',
      };
    } else if (kind === 'answer-space') {
      item = {
        id: createId('ov'),
        kind: 'answer-space',
        xPct: 8,
        yPct: 35 + offset,
        wPct: 84,
        hPct: 18,
        spaceStyle: 'box',
        label: 'Cevap:',
      };
    } else {
      item = {
        id: createId('ov'),
        kind: 'image',
        xPct: 15 + offset,
        yPct: 20 + offset,
        wPct: 32,
        hPct: 18,
        imageDataUrl,
      };
    }

    const nextPages = basePages.map((p) =>
      p.id === targetPage!.id ? { ...p, overlays: [...p.overlays, item] } : p,
    );
    onChangePages(nextPages);
    setSelectedOverlayId(item.id);
  };

  const handleAddImageOverlay = async (file: File) => {
    setBusyMessage('Görsel ekleniyor...');
    try {
      const dataUrl = await compressImageToDataUrl(file, {
        maxDim: 1100,
        quality: 0.86,
      });
      if (selectedOverlay?.kind === 'image' && activePage) {
        updateOverlay(activePage.id, selectedOverlay.id, { imageDataUrl: dataUrl });
        onNotify('Katman görseli güncellendi.');
      } else {
        addOverlay('image', dataUrl);
        onNotify('Görsel A4 kâğıdına eklendi.');
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Görsel eklenemedi.');
    } finally {
      setBusyMessage('');
    }
  };

  const handleWorkspacePaste = async (e: React.ClipboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const file = extractClipboardImage(e);
    if (!file) return;
    e.preventDefault();
    if (!activePage || !activePage.backgroundDataUrl) {
      await handleUploadPages([file]);
    } else {
      await handleAddImageOverlay(file);
    }
  };

  const duplicateOverlay = () => {
    if (!activePage || !selectedOverlay) return;
    const copy: A4OverlayItem = {
      ...selectedOverlay,
      id: createId('ov'),
      xPct: round1(clamp(selectedOverlay.xPct + 2.5, 0, 100 - selectedOverlay.wPct)),
      yPct: round1(clamp(selectedOverlay.yPct + 2.5, 0, 100 - selectedOverlay.hPct)),
    };
    updatePage(activePage.id, (p) => ({ ...p, overlays: [...p.overlays, copy] }));
    setSelectedOverlayId(copy.id);
  };

  const moveOverlayZ = (dir: 'up' | 'down') => {
    if (!activePage || !selectedOverlay) return;
    const idx = activePage.overlays.findIndex((o) => o.id === selectedOverlay.id);
    if (idx < 0) return;
    const targetIdx = dir === 'up' ? idx + 1 : idx - 1;
    if (targetIdx < 0 || targetIdx >= activePage.overlays.length) return;
    const copy = [...activePage.overlays];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    updatePage(activePage.id, (p) => ({ ...p, overlays: copy }));
  };

  const removePage = (pageId: string) => {
    const next = pages
      .filter((p) => p.id !== pageId)
      .map((p, i) => ({ ...p, order: i, title: `Sayfa ${i + 1}` }));
    onChangePages(next);
    if (activePageId === pageId) {
      setActivePageId(next[0]?.id ?? '');
      setSelectedOverlayId(null);
    }
    onNotify('A4 sayfası kaldırıldı.');
  };

  const movePage = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= pages.length) return;
    const copy = [...pages];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChangePages(copy.map((p, i) => ({ ...p, order: i, title: `Sayfa ${i + 1}` })));
  };

  const startDrag = (
    e: React.PointerEvent,
    pageId: string,
    overlay: A4OverlayItem,
    mode: 'move' | 'resize',
  ) => {
    e.stopPropagation();
    const sheetEl = sheetRefs.current[pageId];
    if (!sheetEl) return;
    setActivePageId(pageId);
    setSelectedOverlayId(overlay.id);
    dragRef.current = {
      pageId,
      overlayId: overlay.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origX: overlay.xPct,
      origY: overlay.yPct,
      origW: overlay.wPct,
      origH: overlay.hPct,
      sheetRect: sheetEl.getBoundingClientRect(),
    };
  };

  return (
    <div
      className="a4-studio-wrap"
      onPaste={handleWorkspacePaste}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={() => setIsDraggingFile(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFile(false);
        if (e.dataTransfer.files?.length) {
          void handleUploadPages(e.dataTransfer.files);
        }
      }}
    >
      {/* Hidden file inputs */}
      <input
        ref={pageFileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => {
          if (e.target.files?.length) {
            void handleUploadPages(e.target.files);
          }
          e.target.value = '';
        }}
      />
      <input
        ref={bgReplaceInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleReplaceBackground(f);
          e.target.value = '';
        }}
      />
      <input
        ref={overlayImgInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleAddImageOverlay(f);
          e.target.value = '';
        }}
      />

      {/* Mobile pane switch */}
      <div className="mobile-pane-switch" role="tablist" aria-label="A4 Düzenleyici görünümü">
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === 'editor'}
          className={`btn btn-sm ${mobilePane === 'editor' ? 'is-active' : ''}`}
          onClick={() => setMobilePane('editor')}
        >
          Araçlar &amp; Katmanlar
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === 'preview'}
          className={`btn btn-sm ${mobilePane === 'preview' ? 'is-active' : ''}`}
          onClick={() => setMobilePane('preview')}
        >
          A4 Kâğıdı ({pages.length})
        </button>
      </div>

      <main className="workspace">
        {/* LEFT PANE: A4 Page Manager & Layer Inspector */}
        <section
          ref={editorPaneRef}
          className={`editor-pane ${mobilePane === 'editor' ? '' : 'is-hidden-mobile'}`}
          aria-label="A4 Kâğıt Araçları"
        >
          <div className="panel-card">
            <div className="panel-card-header">
              <h2 className="panel-title">A4 At &amp; Düzenle</h2>
              <span className="pill-meta tabular-nums">{pages.length} sayfa</span>
            </div>
            <p className="muted-sm" style={{ marginTop: 0, marginBottom: '0.6rem' }}>
              Hazır bir sınav kâğıdı görselini (PNG, JPG, WebP) sürükleyip bırakın, yükleyin veya{' '}
              <code>Ctrl+V</code> ile yapıştırın. Üzerindeki eski yazıları beyaz kapatıcıyla silip
              yeni metin, açık uçlu cevap alanı veya görsel ekleyerek A4 yazdırın.
            </p>
            <div className="row-actions" style={{ flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => pageFileInputRef.current?.click()}
              >
                + A4 Görseli Yükle
              </button>
              <button type="button" className="btn btn-sm" onClick={addBlankPage}>
                + Boş A4 Sayfası
              </button>
            </div>
            {busyMessage && <p className="muted-sm" style={{ marginTop: '0.45rem' }}>{busyMessage}</p>}

            {pages.length > 0 && (
              <div className="a4-page-list">
                {pages.map((p, idx) => (
                  <div
                    key={p.id}
                    className={`a4-page-row ${activePage?.id === p.id ? 'is-active' : ''}`}
                  >
                    <button
                      type="button"
                      className="a4-page-select"
                      onClick={() => {
                        setActivePageId(p.id);
                        setSelectedOverlayId(null);
                      }}
                    >
                      <span>{p.title}</span>
                      <span className="muted-sm tabular-nums">{p.overlays.length} katman</span>
                    </button>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-xs"
                        disabled={idx === 0}
                        onClick={() => movePage(idx, -1)}
                        aria-label={`${p.title} yukarı taşı`}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="btn btn-xs"
                        disabled={idx === pages.length - 1}
                        onClick={() => movePage(idx, 1)}
                        aria-label={`${p.title} aşağı taşı`}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="btn btn-xs btn-danger"
                        onClick={() => removePage(p.id)}
                        aria-label={`${p.title} sil`}
                      >
                        Sil
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activePage && (
              <div className="a4-bg-controls">
                <div className="row-actions" style={{ flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-xs"
                    onClick={() => bgReplaceInputRef.current?.click()}
                  >
                    {activePage.backgroundDataUrl ? 'Zemin Görselini Değiştir' : 'Zemine A4 Görseli Ekle'}
                  </button>
                  {activePage.backgroundDataUrl && (
                    <button
                      type="button"
                      className="btn btn-xs btn-danger"
                      onClick={() =>
                        updatePage(activePage.id, (p) => ({ ...p, backgroundDataUrl: undefined }))
                      }
                    >
                      Zemini Kaldır
                    </button>
                  )}
                </div>

                {activePage.backgroundDataUrl && (
                  <div className="a4-bg-options">
                    <div className="segmented-inline" role="group" aria-label="Zemin sığdırma">
                      <button
                        type="button"
                        className={`btn btn-xs ${(activePage.fitMode ?? 'contain') === 'contain' ? 'is-active' : ''}`}
                        onClick={() => updatePage(activePage.id, (p) => ({ ...p, fitMode: 'contain' }))}
                      >
                        Orantılı Sığdır
                      </button>
                      <button
                        type="button"
                        className={`btn btn-xs ${activePage.fitMode === 'cover' ? 'is-active' : ''}`}
                        onClick={() => updatePage(activePage.id, (p) => ({ ...p, fitMode: 'cover' }))}
                      >
                        Tam A4 Doldur
                      </button>
                    </div>
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={Boolean(activePage.grayscaleScan)}
                        onChange={(e) =>
                          updatePage(activePage.id, (p) => ({
                            ...p,
                            grayscaleScan: e.target.checked,
                          }))
                        }
                      />
                      <span>Fotokopi siyah-beyaz temizliği (kontrast artır)</span>
                    </label>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Add Overlays Toolbar */}
          <div className="panel-card">
            <div className="panel-card-header">
              <h2 className="panel-title">Kâğıt Üzerine Ekle</h2>
            </div>
            <div className="add-question-grid">
              <button type="button" className="btn btn-sm" onClick={() => addOverlay('whiteout')}>
                + Beyaz Kapatıcı (Silgi)
              </button>
              <button type="button" className="btn btn-sm" onClick={() => addOverlay('text')}>
                + Metin Kutusu
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => addOverlay('answer-space')}
              >
                + Açık Uçlu Alan
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => overlayImgInputRef.current?.click()}
              >
                + Görsel / Logo
              </button>
            </div>
          </div>

          {/* Selected Overlay Inspector */}
          {activePage && selectedOverlay ? (
            <div className="panel-card">
              <div className="panel-card-header">
                <h2 className="panel-title">{OVERLAY_LABELS[selectedOverlay.kind]}</h2>
                <div className="row-actions">
                  <button type="button" className="btn btn-xs" onClick={duplicateOverlay}>
                    Çoğalt
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs"
                    onClick={() => moveOverlayZ('up')}
                    title="Üste al"
                  >
                    Öne
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs"
                    onClick={() => moveOverlayZ('down')}
                    title="Alta al"
                  >
                    Arkaya
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs btn-danger"
                    onClick={() => deleteOverlay(activePage.id, selectedOverlay.id)}
                  >
                    Sil
                  </button>
                </div>
              </div>

              {selectedOverlay.kind === 'text' && (
                <div className="a4-inspector-stack">
                  <label className="field">
                    <span>Metin</span>
                    <textarea
                      className="textarea"
                      rows={3}
                      value={selectedOverlay.text ?? ''}
                      onChange={(e) =>
                        updateOverlay(activePage.id, selectedOverlay.id, { text: e.target.value })
                      }
                    />
                  </label>
                  <div className="field-row-2">
                    <label className="field">
                      <span>Yazı Boyutu ({selectedOverlay.fontSizePt ?? 11} pt)</span>
                      <input
                        type="range"
                        min={8}
                        max={28}
                        step={1}
                        value={selectedOverlay.fontSizePt ?? 11}
                        onChange={(e) =>
                          updateOverlay(activePage.id, selectedOverlay.id, {
                            fontSizePt: Number(e.target.value),
                          })
                        }
                      />
                    </label>
                    <label className="field">
                      <span>Hizalama</span>
                      <div className="segmented-inline">
                        {(['left', 'center', 'right'] as const).map((al) => (
                          <button
                            key={al}
                            type="button"
                            className={`btn btn-xs ${(selectedOverlay.align ?? 'left') === al ? 'is-active' : ''}`}
                            onClick={() =>
                              updateOverlay(activePage.id, selectedOverlay.id, { align: al })
                            }
                          >
                            {al === 'left' ? 'Sol' : al === 'center' ? 'Orta' : 'Sağ'}
                          </button>
                        ))}
                      </div>
                    </label>
                  </div>
                  <div className="row-actions" style={{ flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={`btn btn-xs ${selectedOverlay.bold ? 'is-active' : ''}`}
                      onClick={() =>
                        updateOverlay(activePage.id, selectedOverlay.id, {
                          bold: !selectedOverlay.bold,
                        })
                      }
                    >
                      Kalın (B)
                    </button>
                    <button
                      type="button"
                      className={`btn btn-xs ${(selectedOverlay.fontFamily ?? 'serif') === 'serif' ? 'is-active' : ''}`}
                      onClick={() =>
                        updateOverlay(activePage.id, selectedOverlay.id, {
                          fontFamily:
                            (selectedOverlay.fontFamily ?? 'serif') === 'serif' ? 'sans' : 'serif',
                        })
                      }
                    >
                      {(selectedOverlay.fontFamily ?? 'serif') === 'serif' ? 'Serif' : 'Sans'}
                    </button>
                    <button
                      type="button"
                      className={`btn btn-xs ${(selectedOverlay.background ?? 'white') === 'white' ? 'is-active' : ''}`}
                      onClick={() =>
                        updateOverlay(activePage.id, selectedOverlay.id, {
                          background:
                            (selectedOverlay.background ?? 'white') === 'white'
                              ? 'transparent'
                              : 'white',
                        })
                      }
                    >
                      {(selectedOverlay.background ?? 'white') === 'white'
                        ? 'Zemin: Beyaz'
                        : 'Zemin: Şeffaf'}
                    </button>
                  </div>
                </div>
              )}

              {selectedOverlay.kind === 'whiteout' && (
                <div className="a4-inspector-stack">
                  <p className="muted-sm" style={{ margin: 0 }}>
                    Kâğıttaki eski okul adını, tarihi veya istemediğiniz soruyu kapatmak için
                    sürükleyip sağ-alt köşeden boyutlandırın.
                  </p>
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={Boolean(selectedOverlay.bordered)}
                      onChange={(e) =>
                        updateOverlay(activePage.id, selectedOverlay.id, {
                          bordered: e.target.checked,
                        })
                      }
                    />
                    <span>Baskıda ince çerçeve göster</span>
                  </label>
                </div>
              )}

              {selectedOverlay.kind === 'answer-space' && (
                <div className="a4-inspector-stack">
                  <label className="field">
                    <span>Alan Stili</span>
                    <div className="segmented-inline">
                      {(
                        [
                          { id: 'blank', label: 'Boş Alan' },
                          { id: 'box', label: 'Kutulu' },
                          { id: 'lines', label: 'Çizgili' },
                          { id: 'grid', label: 'Kareli' },
                        ] as { id: AnswerSpaceStyle; label: string }[]
                      ).map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          className={`btn btn-xs ${(selectedOverlay.spaceStyle ?? 'box') === st.id ? 'is-active' : ''}`}
                          onClick={() =>
                            updateOverlay(activePage.id, selectedOverlay.id, { spaceStyle: st.id })
                          }
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </label>
                  <label className="field">
                    <span>Üst Etiket (isteğe bağlı)</span>
                    <input
                      type="text"
                      className="input"
                      placeholder="Örn: Cevap / Çözüm:"
                      value={selectedOverlay.label ?? ''}
                      onChange={(e) =>
                        updateOverlay(activePage.id, selectedOverlay.id, { label: e.target.value })
                      }
                    />
                  </label>
                </div>
              )}

              {selectedOverlay.kind === 'image' && (
                <div className="a4-inspector-stack">
                  <button
                    type="button"
                    className="btn btn-xs"
                    onClick={() => overlayImgInputRef.current?.click()}
                  >
                    Görseli Değiştir
                  </button>
                </div>
              )}

              <div className="a4-geom-grid tabular-nums">
                <label className="field">
                  <span>X ({selectedOverlay.xPct}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={95}
                    step={0.5}
                    value={selectedOverlay.xPct}
                    onChange={(e) =>
                      updateOverlay(activePage.id, selectedOverlay.id, {
                        xPct: Number(e.target.value),
                      })
                    }
                  />
                </label>
                <label className="field">
                  <span>Y ({selectedOverlay.yPct}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={95}
                    step={0.5}
                    value={selectedOverlay.yPct}
                    onChange={(e) =>
                      updateOverlay(activePage.id, selectedOverlay.id, {
                        yPct: Number(e.target.value),
                      })
                    }
                  />
                </label>
                <label className="field">
                  <span>Genişlik ({selectedOverlay.wPct}%)</span>
                  <input
                    type="range"
                    min={4}
                    max={100}
                    step={0.5}
                    value={selectedOverlay.wPct}
                    onChange={(e) =>
                      updateOverlay(activePage.id, selectedOverlay.id, {
                        wPct: Number(e.target.value),
                      })
                    }
                  />
                </label>
                <label className="field">
                  <span>Yükseklik ({selectedOverlay.hPct}%)</span>
                  <input
                    type="range"
                    min={2.5}
                    max={95}
                    step={0.5}
                    value={selectedOverlay.hPct}
                    onChange={(e) =>
                      updateOverlay(activePage.id, selectedOverlay.id, {
                        hPct: Number(e.target.value),
                      })
                    }
                  />
                </label>
              </div>
            </div>
          ) : (
            activePage &&
            activePage.overlays.length > 0 && (
              <div className="panel-card">
                <div className="panel-card-header">
                  <h2 className="panel-title">Sayfadaki Katmanlar</h2>
                </div>
                <div className="a4-layer-list">
                  {activePage.overlays.map((ov, idx) => (
                    <button
                      key={ov.id}
                      type="button"
                      className="a4-layer-item"
                      onClick={() => setSelectedOverlayId(ov.id)}
                    >
                      <span>
                        {idx + 1}. {OVERLAY_LABELS[ov.kind]}
                      </span>
                      <span className="muted-sm">
                        {ov.kind === 'text' ? (ov.text ?? '').slice(0, 22) : `${ov.wPct}% × ${ov.hPct}%`}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )
          )}
        </section>

        {/* RIGHT PANE: Interactive A4 Canvas Sheets */}
        <section
          className={`preview-pane ${mobilePane === 'preview' ? '' : 'is-hidden-mobile'}`}
          aria-label="A4 Kâğıt Tuvali"
        >
          <div className="preview-toolbar">
            <div className="row-actions" style={{ flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-xs"
                onClick={() => pageFileInputRef.current?.click()}
              >
                + A4 Yükle
              </button>
              <button type="button" className="btn btn-xs" onClick={() => addOverlay('whiteout')}>
                + Kapatıcı
              </button>
              <button type="button" className="btn btn-xs" onClick={() => addOverlay('text')}>
                + Metin
              </button>
              <button
                type="button"
                className="btn btn-xs"
                onClick={() => addOverlay('answer-space')}
              >
                + Açık Uçlu Alan
              </button>
            </div>
            <button type="button" className="btn btn-primary btn-xs btn-with-icon" onClick={onPrint}>
              <IconPrint size={13} />
              <span>A4 Yazdır / PDF</span>
            </button>
          </div>

          <div
            ref={previewScrollRef}
            className={`preview-scroll ${isDraggingFile ? 'is-drop-active' : ''}`}
            onClick={() => setSelectedOverlayId(null)}
          >
            <div className="print-stage">
              {pages.length === 0 ? (
                <article
                  className="a4-sheet a4-canvas-sheet a4-empty-dropzone"
                  aria-label="A4 kâğıdı yükleme alanı"
                >
                  <div className="a4-dropzone-inner">
                    <p className="a4-dropzone-badge">A4 · 210 × 297 mm</p>
                    <h3>Hazır A4 Sınav Kâğıdını Buraya Bırak</h3>
                    <p>
                      Taradığınız, fotoğrafını çektiğiniz veya ekran görüntüsü aldığınız A4
                      yazılıyı buraya sürükleyip bırakın ya da <strong>Ctrl+V</strong> ile
                      yapıştırın. Üzerindeki eski yerleri beyazla kapatıp yeni metin ve açık uçlu
                      cevap alanı ekleyebilirsiniz.
                    </p>
                    <div className="row-actions" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={(e) => {
                          e.stopPropagation();
                          pageFileInputRef.current?.click();
                        }}
                      >
                        A4 Görseli Seç (PNG / JPG)
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          addBlankPage();
                        }}
                      >
                        Boş A4 Sayfası Aç
                      </button>
                    </div>
                  </div>
                </article>
              ) : (
                pages.map((page) => (
                  <article
                    key={page.id}
                    ref={(el) => {
                      sheetRefs.current[page.id] = el;
                    }}
                    className={`a4-sheet a4-canvas-sheet ${activePage?.id === page.id ? 'is-active-page' : ''}`}
                    aria-label={page.title}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActivePageId(page.id);
                      setSelectedOverlayId(null);
                    }}
                  >
                    {page.backgroundDataUrl && (
                      <img
                        src={page.backgroundDataUrl}
                        alt={`${page.title} zemin görseli`}
                        className={`a4-canvas-bg ${page.fitMode === 'cover' ? 'fit-cover' : 'fit-contain'} ${page.grayscaleScan ? 'is-scan-clean' : ''}`}
                        draggable={false}
                      />
                    )}

                    {page.overlays.map((ov) => {
                      const isSelected = selectedOverlayId === ov.id && activePage?.id === page.id;
                      return (
                        <div
                          key={ov.id}
                          className={`a4-overlay a4-overlay-${ov.kind} ${isSelected ? 'is-selected' : ''} ${ov.bordered ? 'is-bordered' : ''}`}
                          style={{
                            left: `${ov.xPct}%`,
                            top: `${ov.yPct}%`,
                            width: `${ov.wPct}%`,
                            height: `${ov.hPct}%`,
                          }}
                          onPointerDown={(e) => startDrag(e, page.id, ov, 'move')}
                          onClick={(e) => {
                            e.stopPropagation();
                            setActivePageId(page.id);
                            setSelectedOverlayId(ov.id);
                          }}
                        >
                          {ov.kind === 'text' && (
                            <div
                              className={`a4-overlay-text-body ${ov.fontFamily === 'sans' ? 'font-sans' : 'font-serif'} ${ov.background === 'transparent' ? 'bg-transparent' : 'bg-white'}`}
                              style={{
                                fontSize: `${ov.fontSizePt ?? 11}pt`,
                                fontWeight: ov.bold ? 700 : 400,
                                textAlign: ov.align ?? 'left',
                              }}
                            >
                              {ov.text || ''}
                            </div>
                          )}

                          {ov.kind === 'answer-space' && (
                            <div className={`a4-overlay-space a4-overlay-space-${ov.spaceStyle ?? 'box'}`}>
                              {ov.label && <span className="a4-overlay-space-label">{ov.label}</span>}
                            </div>
                          )}

                          {ov.kind === 'image' && ov.imageDataUrl && (
                            <img
                              src={ov.imageDataUrl}
                              alt="Eklenen görsel"
                              className="a4-overlay-img"
                              draggable={false}
                            />
                          )}

                          {isSelected && (
                            <button
                              type="button"
                              className="a4-resize-handle"
                              aria-label="Boyutlandır"
                              onPointerDown={(e) => startDrag(e, page.id, ov, 'resize')}
                            />
                          )}
                        </div>
                      );
                    })}
                  </article>
                ))
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
