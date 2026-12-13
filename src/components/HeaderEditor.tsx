import { useRef, useState } from 'react';
import type { ExamHeader } from '../domain/types';
import { compressImageToDataUrl } from '../domain/imageUtils';

interface HeaderEditorProps {
  header: ExamHeader;
  onChange: (patch: Partial<ExamHeader>) => void;
}

const GRADES = [5, 6, 7, 8, 9, 10, 11, 12];

export function HeaderEditor({ header, onChange }: HeaderEditorProps) {
  const [expanded, setExpanded] = useState(true);
  const [logoError, setLogoError] = useState('');
  const logoInputRef = useRef<HTMLInputElement>(null);

  const handleLogoFile = async (file: File | undefined) => {
    if (!file) return;
    setLogoError('');
    try {
      const dataUrl = await compressImageToDataUrl(file, {
        maxDim: 240,
        quality: 0.9,
        preserveTransparency: true,
      });
      onChange({ schoolLogoDataUrl: dataUrl });
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'Logo yüklenemedi.');
    } finally {
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  return (
    <section className="section-block" aria-labelledby="header-editor-heading">
      <div className="section-head">
        <h2 id="header-editor-heading" className="section-title">
          MEB Yazılı Başlık Bilgileri
        </h2>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          aria-expanded={expanded}
          aria-controls="header-editor-fields"
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? 'Daralt' : 'Genişlet'}
        </button>
      </div>

      {expanded && (
        <div id="header-editor-fields" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="hdr-school" className="field-label">Okul Adı</label>
              <input
                id="hdr-school"
                className="input"
                type="text"
                value={header.schoolName}
                onChange={(e) => onChange({ schoolName: e.target.value })}
                placeholder="Örn. Atatürk Anadolu Lisesi"
              />
            </div>

            <div className="field">
              <label htmlFor="hdr-year" className="field-label">Eğitim-Öğretim Yılı</label>
              <input
                id="hdr-year"
                className="input"
                type="text"
                value={header.academicYear}
                onChange={(e) => onChange({ academicYear: e.target.value })}
                placeholder="2026-2027"
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="hdr-title" className="field-label">Dönem / Yazılı Başlığı</label>
              <input
                id="hdr-title"
                className="input"
                type="text"
                value={header.examTitle}
                onChange={(e) => onChange({ examTitle: e.target.value })}
                placeholder="1. Dönem 1. Yazılı Sınavı"
              />
            </div>

            <div className="field">
              <label htmlFor="hdr-subject" className="field-label">Ders</label>
              <input
                id="hdr-subject"
                className="input"
                type="text"
                value={header.subject}
                onChange={(e) => onChange({ subject: e.target.value })}
                placeholder="Matematik"
              />
            </div>
          </div>

          <div className="form-grid-3">
            <div className="field">
              <label htmlFor="hdr-grade" className="field-label">Sınıf</label>
              <select
                id="hdr-grade"
                className="select"
                value={header.grade}
                onChange={(e) => onChange({ grade: Number(e.target.value) })}
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>{g}. Sınıf</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="hdr-date" className="field-label">Tarih</label>
              <input
                id="hdr-date"
                className="input"
                type="date"
                value={header.date}
                onChange={(e) => onChange({ date: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="hdr-duration" className="field-label">Süre (dk)</label>
              <input
                id="hdr-duration"
                className="input"
                type="number"
                min={10}
                max={180}
                step={5}
                value={header.durationMinutes}
                onChange={(e) => onChange({ durationMinutes: Math.max(10, Number(e.target.value) || 40) })}
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="hdr-teacher" className="field-label">Öğretmen / Zümre</label>
              <input
                id="hdr-teacher"
                className="input"
                type="text"
                value={header.teacherName}
                onChange={(e) => onChange({ teacherName: e.target.value })}
                placeholder="Örn. Matematik Zümresi"
              />
            </div>

            <div className="field" style={{ justifyContent: 'flex-end' }}>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={header.showStudentBox}
                  onChange={(e) => onChange({ showStudentBox: e.target.checked })}
                />
                <span>Öğrenci Ad-Soyad / Sınıf / No / Puan kutusunu göster</span>
              </label>
            </div>
          </div>

          <div className="field">
            <label htmlFor="hdr-instructions" className="field-label">Sınav Yönergesi (isteğe bağlı)</label>
            <input
              id="hdr-instructions"
              className="input"
              type="text"
              value={header.instructions ?? ''}
              onChange={(e) => onChange({ instructions: e.target.value })}
              placeholder="Örn. Açık uçlu sorularda işlem adımlarını yazınız."
            />
          </div>

          <div className="field">
            <span className="field-label">Okul Logosu / MEB Amblemi (isteğe bağlı)</span>
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              {header.schoolLogoDataUrl && (
                <img
                  src={header.schoolLogoDataUrl}
                  alt="Okul logosu önizlemesi"
                  style={{ height: '32px', width: 'auto', maxWidth: '48px', objectFit: 'contain', border: '1px solid var(--border-hairline)', borderRadius: '4px', background: '#fff', padding: '2px' }}
                />
              )}
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => logoInputRef.current?.click()}
              >
                {header.schoolLogoDataUrl ? 'Logoyu Değiştir' : '+ Okul Logosu Yükle'}
              </button>
              {header.schoolLogoDataUrl && (
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => onChange({ schoolLogoDataUrl: undefined })}
                >
                  Logoyu Kaldır
                </button>
              )}
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="sr-only"
                aria-label="Okul logosu görseli seç"
                onChange={(e) => void handleLogoFile(e.target.files?.[0])}
              />
            </div>
            {logoError && (
              <div className="notice-box err" role="alert">
                {logoError}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
