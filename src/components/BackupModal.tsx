import { useRef, useState } from 'react';
import type { BackupPayload, ExamDraft } from '../domain/types';
import { parseAndValidateBackup } from '../domain/backup';
import { ModalFrame } from './ModalFrame';

export type BuiltinTemplateId = 'open-math9' | 'math9' | 'physics10' | 'literature11';

interface BackupModalProps {
  drafts: ExamDraft[];
  activeDraftId: string;
  onClose: () => void;
  onLoadTemplate: (templateId: BuiltinTemplateId) => void;
  onCreateBlankDraft: () => void;
  onDeleteDraft: (id: string) => void;
  onDownloadBackup: () => void;
  onRestoreBackup: (payload: BackupPayload, mode: 'merge' | 'replace') => void;
}

export function BackupModal({
  drafts,
  activeDraftId,
  onClose,
  onLoadTemplate,
  onCreateBlankDraft,
  onDeleteDraft,
  onDownloadBackup,
  onRestoreBackup,
}: BackupModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const payload = parseAndValidateBackup(text);
      onRestoreBackup(payload, restoreMode);
      setStatusMessage({
        type: 'ok',
        text: `${payload.drafts.length} sınav taslağı ve ${payload.questionBank.length} havuz sorusu aktarıldı.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Yedek dosyası okunamadı.',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <ModalFrame title="Hazır Şablonlar, Taslaklar ve JSON Yedek" onClose={onClose}>
      <section className="section-block">
        <div className="section-head">
          <h3 className="section-title">Hazır 100 Puanlık Yazılı Şablonları</h3>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              onCreateBlankDraft();
              onClose();
            }}
          >
            + Yeni Boş Yazılı
          </button>
        </div>
        <div className="template-list">
          <button
            type="button"
            className="template-card"
            onClick={() => {
              onLoadTemplate('open-math9');
              onClose();
            }}
          >
            <strong>MEB Yeni Sistem %100 Açık Uçlu (9. Sınıf Mat)</strong>
            <span>5 soru · 100 puan · Boş/kutulu/kareli alan + rubrik</span>
          </button>

          <button
            type="button"
            className="template-card"
            onClick={() => {
              onLoadTemplate('math9');
              onClose();
            }}
          >
            <strong>9. Sınıf Matematik (Maarif Modeli)</strong>
            <span>9 soru · 100 puan · Karma + rubrikli</span>
          </button>

          <button
            type="button"
            className="template-card"
            onClick={() => {
              onLoadTemplate('physics10');
              onClose();
            }}
          >
            <strong>10. Sınıf Fizik</strong>
            <span>9 soru · 100 puan · Elektrik ve basınç</span>
          </button>

          <button
            type="button"
            className="template-card"
            onClick={() => {
              onLoadTemplate('literature11');
              onClose();
            }}
          >
            <strong>11. Sınıf Türk Dili ve Edebiyatı</strong>
            <span>9 soru · 100 puan · Hikâye, şiir, cümle ögeleri</span>
          </button>
        </div>
      </section>

      <section className="section-block">
        <div className="section-head">
          <h3 className="section-title">Kayıtlı Taslaklar ({drafts.length})</h3>
        </div>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {drafts.map((d) => (
            <li
              key={d.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                padding: '6px 8px',
                border: '1px solid var(--border-hairline)',
                borderRadius: 'var(--radius-control)',
                background: 'var(--surface-page)',
              }}
            >
              <div>
                <strong>
                  {d.header.grade}. Sınıf {d.header.subject}
                </strong>{' '}
                <span className="helper-text">
                  ({d.header.examTitle} · {d.questions.length} soru)
                  {d.id === activeDraftId ? ' · Aktif' : ''}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-danger"
                disabled={drafts.length <= 1}
                onClick={() => onDeleteDraft(d.id)}
                title={drafts.length <= 1 ? 'Son taslak silinemez' : 'Taslağı sil'}
              >
                Sil
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="section-block" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <h3 className="section-title">Tek Dosya (.json) Yedekleme ve Taşıma</h3>
        <p className="helper-text">
          Tüm sınav taslaklarınız ve soru havuzunuz başka bir bilgisayara taşınabilir tek bir JSON dosyasına kaydedilir. Hiçbir veri sunucuya gönderilmez.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <button type="button" className="btn btn-primary" onClick={onDownloadBackup}>
            Yedeği İndir (.json)
          </button>

          <select
            aria-label="Geri yükleme modu"
            className="select select-inline"
            value={restoreMode}
            onChange={(e) => setRestoreMode(e.target.value as 'merge' | 'replace')}
          >
            <option value="merge">Mevcut verilerle birleştir</option>
            <option value="replace">Mevcut verilerin yerine yaz</option>
          </select>

          <button
            type="button"
            className="btn"
            onClick={() => fileInputRef.current?.click()}
          >
            Yedek Dosyası Yükle (.json)
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="sr-only"
            aria-label="JSON yedek dosyası seç"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
          />
        </div>

        {statusMessage && (
          <div className={`notice-box ${statusMessage.type}`} role="status">
            {statusMessage.text}
          </div>
        )}
      </section>
    </ModalFrame>
  );
}
