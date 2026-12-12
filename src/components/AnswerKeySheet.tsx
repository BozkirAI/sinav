import type { ExamDraft } from '../domain/types';
import { buildAnswerKeyReport } from '../domain/shuffle';
import { QUESTION_TYPE_LABELS } from '../domain/scoring';

interface AnswerKeySheetProps {
  draft: ExamDraft;
}

export function AnswerKeySheet({ draft }: AnswerKeySheetProps) {
  const report = buildAnswerKeyReport(draft.questions, draft.shuffleSeed, draft.shuffleMode);
  const { header, layout } = draft;

  return (
    <article
      className={`a4-sheet font-${layout.fontFamily}`}
      aria-label="Cevap Anahtarı ve Rubrik Sayfası"
    >
      <header className="a4-header">
        <div className="a4-header-center">
          <p className="a4-school">{header.schoolName || 'OKUL ADI'}</p>
          <p className="a4-exam-title">
            {header.grade}. SINIF {(header.subject || 'DERS').toLocaleUpperCase('tr-TR')} CEVAP ANAHTARI VE DEĞERLENDİRME RUBRİĞİ
          </p>
          <p className="a4-header-meta">
            {header.academicYear} · {header.examTitle} · Karıştırma Kodu: #{draft.shuffleSeed} · Toplam: {report.totalPoints} Puan
          </p>
        </div>
        <div className="a4-group-stamp">
          <span className="a4-group-letter">A/B</span>
          <span className="a4-group-label">ANAHTAR</span>
        </div>
      </header>

      <h3 className="a4-section-heading">1. A ve B Grubu Karşılaştırmalı Cevap Anahtarı</h3>
      <table className="a4-table">
        <thead>
          <tr>
            <th>A Soru</th>
            <th>Tür</th>
            <th>A Cevap</th>
            <th>Puan</th>
            <th>B Soru</th>
            <th>B Cevap</th>
            <th>B → A Karşılığı</th>
            <th>Kazanım</th>
          </tr>
        </thead>
        <tbody>
          {report.comparisonRows.map((row) => (
            <tr key={row.rowNumber}>
              <td><strong>{row.groupA?.displayNumber ?? '-'}</strong></td>
              <td>{row.groupA ? QUESTION_TYPE_LABELS[row.groupA.type] : '-'}</td>
              <td><strong>{row.groupA?.answerLabel ?? '-'}</strong></td>
              <td>{row.groupA?.points ?? '-'}</td>
              <td><strong>{row.groupB?.displayNumber ?? '-'}</strong></td>
              <td><strong>{row.groupB?.answerLabel ?? '-'}</strong></td>
              <td>{row.groupB ? `A-${row.groupB.originalNumberA}` : '-'}</td>
              <td>{row.groupA?.outcomeCode ?? '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {report.openEndedItems.length > 0 && (
        <>
          <h3 className="a4-section-heading">2. Açık Uçlu Sorular Puanlama Rubriği (A Grubu Numaralarına Göre)</h3>
          {report.openEndedItems.map(({ displayNumber, question }) => {
            const bMatch = report.groupB.find((b) => b.questionId === question.id);
            return (
              <div key={question.id} className="a4-rubric-card">
                <h4>
                  A-{displayNumber}
                  {bMatch ? ` / B-${bMatch.displayNumber}` : ''} ({question.points} puan)
                  {question.outcomeCode ? ` [${question.outcomeCode}]` : ''}
                </h4>
                <p style={{ margin: '0 0 6px', fontSize: '9pt' }}>{question.text}</p>
                <table className="a4-table" style={{ marginBottom: 0 }}>
                  <thead>
                    <tr>
                      <th style={{ width: '48px' }}>Adım</th>
                      <th>Değerlendirme Ölçütü</th>
                      <th style={{ width: '70px' }}>Puan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(question.rubric ?? []).length === 0 ? (
                      <tr>
                        <td>1</td>
                        <td>Rubrik ölçütü girilmemiş.</td>
                        <td>{question.points}</td>
                      </tr>
                    ) : (
                      (question.rubric ?? []).map((item, idx) => (
                        <tr key={item.id}>
                          <td>{idx + 1}</td>
                          <td>{item.criterion || '-'}</td>
                          <td><strong>{item.points}</strong></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            );
          })}
        </>
      )}

      <h3 className="a4-section-heading">3. Kazanım Dağılım Tablosu</h3>
      <table className="a4-table">
        <thead>
          <tr>
            <th>Kazanım Kodu</th>
            <th>Soru Numaraları (A Grubu)</th>
            <th>Toplam Puan</th>
          </tr>
        </thead>
        <tbody>
          {report.outcomeSummary.map((row) => (
            <tr key={row.code}>
              <td><strong>{row.code}</strong></td>
              <td>{row.questionNumbersA.map((n) => `S${n}`).join(', ')}</td>
              <td>{row.totalPoints} puan</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}
