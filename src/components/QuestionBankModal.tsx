import { useMemo, useState } from 'react';
import type { Question, QuestionType } from '../domain/types';
import { getQuestionAnswerLabel, QUESTION_TYPE_LABELS } from '../domain/scoring';
import { ModalFrame } from './ModalFrame';

interface QuestionBankModalProps {
  bank: Question[];
  onClose: () => void;
  onAddToExam: (question: Question) => void;
  onDeleteFromBank: (id: string) => void;
}

export function QuestionBankModal({
  bank,
  onClose,
  onAddToExam,
  onDeleteFromBank,
}: QuestionBankModalProps) {
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<QuestionType | 'all'>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR');
    return bank.filter((item) => {
      if (filterType !== 'all' && item.type !== filterType) return false;
      if (!q) return true;
      return (
        item.text.toLocaleLowerCase('tr-TR').includes(q) ||
        (item.outcomeCode ?? '').toLocaleLowerCase('tr-TR').includes(q)
      );
    });
  }, [bank, query, filterType]);

  return (
    <ModalFrame title={`Kişisel Soru Havuzu (${bank.length} soru)`} onClose={onClose}>
      <p className="helper-text">
        Havuzunuz yalnızca bu tarayıcıda (IndexedDB) saklanır. Soru kartlarındaki "Havuza Ekle" düğmesiyle sık kullandığınız soruları buraya kaydedebilirsiniz.
      </p>

      <div className="form-grid-2">
        <div className="field">
          <label htmlFor="bank-search" className="field-label">Metin veya kazanım kodu ara</label>
          <input
            id="bank-search"
            className="input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Örn. MAT.9.1 veya denklem"
          />
        </div>
        <div className="field">
          <label htmlFor="bank-type" className="field-label">Soru türü</label>
          <select
            id="bank-type"
            className="select"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as QuestionType | 'all')}
          >
            <option value="all">Tüm türler</option>
            <option value="multiple-choice">Çoktan Seçmeli</option>
            <option value="open-ended">Açık Uçlu / Klasik</option>
            <option value="true-false">Doğru / Yanlış</option>
            <option value="fill-blank">Boşluk Doldurma</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="notice-box" role="status">
          {bank.length === 0
            ? 'Soru havuzu boş. Editörde herhangi bir sorudaki "Havuza Ekle" düğmesine basarak soru saklayabilirsiniz.'
            : 'Arama filtresine uyan soru bulunamadı.'}
        </div>
      ) : (
        <ul className="question-list">
          {filtered.map((q) => (
            <li key={q.id} className="q-card">
              <div className="q-card-head">
                <div className="q-badge-group">
                  <span className="q-type-tag">
                    {QUESTION_TYPE_LABELS[q.type]} · {q.points}p
                  </span>
                  {q.outcomeCode && <span className="helper-text">[{q.outcomeCode}]</span>}
                </div>
                <div className="q-actions">
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => onAddToExam(q)}
                  >
                    Sınava Ekle
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => onDeleteFromBank(q.id)}
                  >
                    Sil
                  </button>
                </div>
              </div>
              <div style={{ fontSize: '13px', whiteSpace: 'pre-wrap' }}>{q.text}</div>
              <div className="helper-text">Yanıt: {getQuestionAnswerLabel(q)}</div>
            </li>
          ))}
        </ul>
      )}
    </ModalFrame>
  );
}
