import type { ExamDraft } from '../domain/types';
import { OPTION_LETTERS } from '../domain/scoring';

interface OpticalFormSheetProps {
  draft: ExamDraft;
}

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export function OpticalFormSheet({ draft }: OpticalFormSheetProps) {
  const { header, layout, questions } = draft;
  const mcCount = questions.filter((q) => q.type === 'multiple-choice').length;
  const autoCount = Math.max(mcCount || questions.length, 10);
  const totalSlots =
    layout.opticalQuestionCount === 'auto'
      ? Math.min(60, autoCount)
      : Math.min(60, Math.max(5, layout.opticalQuestionCount));

  const letters = OPTION_LETTERS.slice(0, layout.opticalOptionCount);
  const half = Math.ceil(totalSlots / 2);

  return (
    <article
      className={`a4-sheet font-${layout.fontFamily}`}
      aria-label="A4 Optik Cevap Formu"
    >
      <header className="a4-header">
        <div className="a4-header-center">
          <p className="a4-school">{header.schoolName || 'OKUL ADI'}</p>
          <p className="a4-exam-title">
            OPTİK CEVAP FORMU · {header.grade}. SINIF {(header.subject || 'DERS').toLocaleUpperCase('tr-TR')}
          </p>
          <p className="a4-header-meta">
            {header.academicYear} · {header.examTitle} · Yuvarlakların içini koyu kurşun kalemle taşmadan doldurunuz.
          </p>
        </div>
        <div className="a4-group-stamp">
          <span className="a4-group-letter">OPTİK</span>
          <span className="a4-group-label">{totalSlots} SORU</span>
        </div>
      </header>

      <div className="optical-top-grid">
        <div className="optical-box">
          <h3 className="optical-box-title">Öğrenci Bilgileri ve Kitapçık Türü</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '9.5pt' }}>
            <div>Adı Soyadı: ................................................................</div>
            <div>Sınıf / Şube: ............................ &nbsp;&nbsp; İmza: ........................</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '6px' }}>
              <strong>Kitapçık Türü:</strong>
              <span className="optical-bubble">A</span>
              <span className="optical-bubble">B</span>
            </div>
            <div style={{ fontSize: '8.5pt', borderTop: '0.5pt dashed #555', paddingTop: '6px' }}>
              Doğru kodlama: Baloncuğun tamamını doldurunuz. Birden fazla şık işaretlenen sorular geçersiz sayılır.
            </div>
          </div>
        </div>

        <div className="optical-box">
          <h3 className="optical-box-title">Okul Numarası Kodlama (5 Hane)</h3>
          <div className="optical-id-grid">
            {[1, 2, 3, 4, 5].map((col) => (
              <div key={col} className="optical-id-col">
                <div className="optical-digit-box" aria-hidden="true" />
                {DIGITS.map((digit) => (
                  <span key={digit} className="optical-bubble">
                    {digit}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="optical-box">
        <h3 className="optical-box-title">Cevap Alanı ({totalSlots} Soru · {layout.opticalOptionCount} Şık)</h3>
        <div className="optical-answers-grid">
          {[0, 1].map((colIdx) => {
            const start = colIdx === 0 ? 0 : half;
            const end = colIdx === 0 ? half : totalSlots;
            const slice = Array.from({ length: Math.max(0, end - start) }, (_, i) => start + i + 1);
            return (
              <div key={colIdx}>
                {slice.map((qNum) => (
                  <div key={qNum} className="optical-row">
                    <span className="optical-q-num">{qNum}.</span>
                    <div className="optical-bubbles">
                      {letters.map((letter) => (
                        <span key={letter} className="optical-bubble">
                          {letter}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      <footer className="a4-footer-sign">
        <span>Optik Cevap Formu · {header.schoolName}</span>
        <span>BozkırEdu Sınav Stüdyosu</span>
      </footer>
    </article>
  );
}
