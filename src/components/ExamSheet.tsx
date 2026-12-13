import type { ExamDraft, RenderedExamGroup } from '../domain/types';
import { OPTION_LETTERS } from '../domain/scoring';

interface ExamSheetProps {
  draft: ExamDraft;
  renderedGroup: RenderedExamGroup;
  pageBreakBefore?: boolean;
}

const TR_DATE_FORMATTER = new Intl.DateTimeFormat('tr-TR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

function formatDateTr(isoDate: string): string {
  if (!isoDate) return '… / … / 202…';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return TR_DATE_FORMATTER.format(parsed);
}

export function ExamSheet({ draft, renderedGroup, pageBreakBefore = false }: ExamSheetProps) {
  const { header, layout } = draft;
  const fontSizePt = Math.min(13, Math.max(9, layout.fontSizePt ?? 10.5));
  const questionGapMm = Math.min(24, Math.max(4, layout.questionGapMm ?? 11));
  const pageMarginMm = Math.min(18, Math.max(8, layout.pageMarginMm ?? 12));
  const showGroupStamp = layout.showGroupStamp !== false;
  const showOutcomeCodes = layout.showOutcomeCodes !== false;
  const showPointsPerQuestion = layout.showPointsPerQuestion !== false;
  const showColumnRule = layout.showColumnRule !== false;

  const sheetStyle = {
    '--a4-font-size': `${fontSizePt}pt`,
    '--a4-q-gap': `${questionGapMm}px`,
    '--a4-margin': `${pageMarginMm}mm`,
  } as React.CSSProperties;

  return (
    <article
      className={`a4-sheet font-${layout.fontFamily}${pageBreakBefore ? ' a4-page-break' : ''}`}
      style={sheetStyle}
      aria-label={`${renderedGroup.group} Grubu Sınav Kâğıdı`}
    >
      <header className={`a4-header${header.schoolLogoDataUrl ? ' has-logo' : ''}${!showGroupStamp ? ' no-stamp' : ''}`}>
        {header.schoolLogoDataUrl && (
          <div className="a4-school-logo-wrap">
            <img
              src={header.schoolLogoDataUrl}
              alt={header.schoolName ? `${header.schoolName} logosu` : 'Okul logosu'}
              className="a4-school-logo"
            />
          </div>
        )}
        <div className="a4-header-center">
          <p className="a4-school">{header.schoolName || 'OKUL ADI'}</p>
          <p className="a4-exam-title">
            {header.academicYear} EĞİTİM-ÖĞRETİM YILI {header.grade}. SINIF {(header.subject || 'DERS').toLocaleUpperCase('tr-TR')} DERSİ {header.examTitle.toLocaleUpperCase('tr-TR')}
          </p>
          <p className="a4-header-meta tabular-nums">
            Tarih: {formatDateTr(header.date)} | Süre: {header.durationMinutes}&nbsp;dk
            {header.teacherName ? ` | ${header.teacherName}` : ''}
          </p>
        </div>
        {showGroupStamp && (
          <div className="a4-group-stamp" aria-label={`${renderedGroup.group} Grubu`}>
            <span className="a4-group-letter">{renderedGroup.group}</span>
            <span className="a4-group-label">GRUBU</span>
          </div>
        )}
      </header>

      {header.showStudentBox && (
        <div className="a4-student-box">
          <div className="a4-student-cell">
            <strong>Adı Soyadı:</strong>
          </div>
          <div className="a4-student-cell">
            <strong>Sınıf / Şube:</strong>
          </div>
          <div className="a4-student-cell">
            <strong>Okul No:</strong>
          </div>
          <div className="a4-student-cell">
            <strong>Puan:</strong>
          </div>
        </div>
      )}

      {header.instructions?.trim() && (
        <div className="a4-instructions">{header.instructions}</div>
      )}

      <div className={`a4-questions-grid${layout.columns === 2 ? ' two-col' : ''}${layout.columns === 2 && !showColumnRule ? ' no-col-rule' : ''}`}>
        {renderedGroup.items.length === 0 ? (
          <p>Henüz soru eklenmedi. Sol panelden soru ekleyerek sınav kâğıdını oluşturabilirsiniz.</p>
        ) : (
          renderedGroup.items.map(({ displayNumber, question }) => {
            const imgPos = question.imagePosition ?? 'below';
            const imgWidthPct = Math.min(100, Math.max(25, question.imageWidthPct ?? 70));
            const figureNode = question.imageDataUrl ? (
              <figure
                className={`a4-q-figure a4-q-figure-${imgPos}`}
                style={imgPos === 'right' ? { flexBasis: `${Math.min(52, imgWidthPct)}%` } : { width: `${imgWidthPct}%` }}
              >
                <img
                  src={question.imageDataUrl}
                  alt={question.imageCaption || `${displayNumber}. soru görseli`}
                  className="a4-q-image"
                />
                {question.imageCaption?.trim() && (
                  <figcaption className="a4-q-caption">{question.imageCaption.trim()}</figcaption>
                )}
              </figure>
            ) : null;

            return (
            <div
              key={`${renderedGroup.group}_${question.id}`}
              className={`a4-question${question.pageBreakBefore ? ' a4-q-break' : ''}`}
            >
              {imgPos === 'above' && figureNode}

              <div className={imgPos === 'right' && figureNode ? 'a4-q-split' : undefined}>
                <div className="a4-q-main">
                  <div className="a4-q-head">
                    <p className="a4-q-stem">
                      <span className="a4-q-num tabular-nums">{displayNumber}.</span>
                      {question.text || '(Soru metni boş)'}
                      {showOutcomeCodes && question.outcomeCode?.trim() && (
                        <span className="a4-q-outcome" translate="no">
                          [{question.outcomeCode.trim()}]
                        </span>
                      )}
                    </p>
                    {showPointsPerQuestion && (
                      <span className="a4-q-pts tabular-nums">({question.points}p)</span>
                    )}
                  </div>

                  {imgPos === 'below' && figureNode}
                </div>
                {imgPos === 'right' && figureNode}
              </div>

              {question.type === 'multiple-choice' && question.options && (
                <ol className="a4-options" type="A">
                  {question.options.map((opt, idx) => (
                    <li key={OPTION_LETTERS[idx]} className="a4-option-item">
                      <span className="a4-option-letter">{OPTION_LETTERS[idx]})</span>
                      <span>{opt || '..............'}</span>
                    </li>
                  ))}
                </ol>
              )}

              {question.type === 'true-false' && (
                <div className="a4-tf-line">( ..... ) Doğru &nbsp;&nbsp;&nbsp; ( ..... ) Yanlış</div>
              )}

              {question.type === 'open-ended' && (() => {
                const spaceStyle = question.answerSpaceStyle ?? 'lines';
                const heightMm = Math.min(150, Math.max(15, question.answerHeightMm ?? 45));
                if (spaceStyle === 'lines') {
                  return (
                    <div className="a4-answer-lines" aria-hidden="true">
                      {Array.from({ length: Math.min(16, Math.max(2, question.answerLines ?? 4)) }).map((_, lineIdx) => (
                        <div key={lineIdx} className="a4-answer-line" />
                      ))}
                    </div>
                  );
                }
                return (
                  <div
                    className={`a4-answer-space a4-space-${spaceStyle}`}
                    style={{ minHeight: `${heightMm}mm` }}
                    aria-label={`Cevap alanı (${heightMm} mm)`}
                  />
                );
              })()}
            </div>
            );
          })
        )}
      </div>

      <footer className="a4-footer-sign tabular-nums">
        <span>
          {layout.footerNote?.trim() || 'Başarılar dileriz.'}{' '}
          {header.teacherName ? `(${header.teacherName})` : ''}
        </span>
        <span>
          {showGroupStamp ? `${renderedGroup.group} Grubu · Kod #${renderedGroup.seed} · ` : ''}
          <span translate="no">BozkırEdu Sınav</span>
        </span>
      </footer>
    </article>
  );
}
