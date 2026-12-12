import { useMemo, useState } from 'react';
import type { Question } from '../domain/types';
import { parseQuestionsFromText } from '../domain/parser';
import { getQuestionAnswerLabel, QUESTION_TYPE_LABELS } from '../domain/scoring';
import { ModalFrame } from './ModalFrame';

interface QuickImportModalProps {
  onClose: () => void;
  onImport: (questions: Question[]) => void;
}

const SAMPLE_TEXT = `1. 3x - 7 = 14 denklemini sağlayan x değeri kaçtır? (10 puan) [MAT.9.1.2]
A) 5
B) 7
C) 9
D) 11
Cevap: B

2. Bir üçgenin iç açılarının toplamı 180 derecedir. (D/Y) (5 puan)
Cevap: Doğru

3. Maddelerin birim hacminin kütlesine ............... denir. (5 puan) [FİZ.9.2.1]
Cevap: özkütle

4. Cumhuriyet Dönemi durum hikâyesinin iki temel özelliğini yazınız. (20 puan) [TDE.11.2.1]
Rubrik:
- Günlük yaşam kesitini ve psikolojik derinliği vurgular (10 puan)
- Serim-düğüm-çözüm zincirinin gevşek yapısını açıklar (10 puan)`;

export function QuickImportModal({ onClose, onImport }: QuickImportModalProps) {
  const [rawText, setRawText] = useState('');
  const [defaultPoints, setDefaultPoints] = useState(10);

  const parsed = useMemo(
    () => (rawText.trim() ? parseQuestionsFromText(rawText, defaultPoints) : { questions: [], warnings: [] }),
    [rawText, defaultPoints],
  );

  return (
    <ModalFrame
      title="Metinden Hızlı İçe Aktar"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={() => setRawText(SAMPLE_TEXT)}>
            Örnek Metin Doldur
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={parsed.questions.length === 0}
            onClick={() => {
              onImport(parsed.questions);
              onClose();
            }}
          >
            {parsed.questions.length} Soruyu Sınava Ekle
          </button>
        </>
      }
    >
      <p className="helper-text">
        Word, PDF, WhatsApp veya dış bir yapay zekâ sohbetinden kopyaladığınız soruları aşağıya yapıştırın.
        Ayrıştırıcı numaralı soruları, şıkları, puanları, kazanım kodlarını ve rubrik maddelerini otomatik tanır.
      </p>

      <div className="form-grid-2">
        <div className="field">
          <label htmlFor="qi-default-pts" className="field-label">Puan belirtilmemişse varsayılan puan</label>
          <input
            id="qi-default-pts"
            className="input"
            type="number"
            min={1}
            max={100}
            value={defaultPoints}
            onChange={(e) => setDefaultPoints(Math.max(1, Number(e.target.value) || 10))}
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="qi-textarea" className="field-label">Soru Metni</label>
        <textarea
          id="qi-textarea"
          className="textarea"
          rows={9}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder={`1. Soru metni… (10 puan) [MAT.9.1.1]\nA) …\nB) …\nC) …\nD) …\nCevap: B`}
        />
      </div>

      {parsed.warnings.length > 0 && (
        <div className="notice-box warn" role="status">
          {parsed.warnings.map((w, i) => (
            <div key={i}>{w}</div>
          ))}
        </div>
      )}

      {parsed.questions.length > 0 && (
        <div className="section-block">
          <div className="field-label" style={{ marginBottom: '8px' }}>
            Algılanan Sorular ({parsed.questions.length} adet ·{' '}
            {parsed.questions.reduce((s, q) => s + q.points, 0)} puan)
          </div>
          <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {parsed.questions.map((q, idx) => (
              <li key={q.id} style={{ fontSize: '12.5px' }}>
                <strong>
                  {idx + 1}. [{QUESTION_TYPE_LABELS[q.type]} · {q.points}p
                  {q.outcomeCode ? ` · ${q.outcomeCode}` : ''}]
                </strong>{' '}
                {q.text.slice(0, 110)}
                {q.text.length > 110 ? '…' : ''} (Yanıt: {getQuestionAnswerLabel(q)})
              </li>
            ))}
          </ul>
        </div>
      )}
    </ModalFrame>
  );
}
