import { useMemo, useRef, useState } from 'react';
import type { AppSettings, ExamHeader, Question, QuestionType } from '../domain/types';
import {
  buildExternalCopyablePrompt,
  BUILTIN_FREE_MODELS,
  fetchLiveFreeModels,
  generateQuestionsWithOpenRouter,
  type AiGenerationParams,
  type DifficultyLevel,
  type OpenRouterModelOption,
} from '../domain/openrouter';
import { getQuestionAnswerLabel, QUESTION_TYPE_LABELS } from '../domain/scoring';
import { ModalFrame } from './ModalFrame';

interface AiAssistantModalProps {
  header: ExamHeader;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onAddQuestions: (questions: Question[]) => void;
  onClose: () => void;
}

export function AiAssistantModal({
  header,
  settings,
  onUpdateSettings,
  onAddQuestions,
  onClose,
}: AiAssistantModalProps) {
  const [tab, setTab] = useState<'byok' | 'prompt'>('byok');
  const [models, setModels] = useState<OpenRouterModelOption[]>(BUILTIN_FREE_MODELS);
  const [loadingModels, setLoadingModels] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [invalidField, setInvalidField] = useState<'topic' | 'key' | null>(null);
  const [infoMsg, setInfoMsg] = useState('');
  const [previewQuestions, setPreviewQuestions] = useState<Question[]>([]);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const topicRef = useRef<HTMLTextAreaElement>(null);
  const apiKeyRef = useRef<HTMLInputElement>(null);

  const [params, setParams] = useState<AiGenerationParams>({
    subject: header.subject || 'Matematik',
    grade: header.grade || 9,
    topicOrNotes: '',
    outcomeCode: '',
    questionType: 'mixed',
    count: 4,
    pointsEach: 10,
    difficulty: 'orta',
    optionCount: 4,
  });

  const activeModelId = settings.customModelId.trim() || settings.openRouterModel || 'openrouter/free';

  const copyablePrompt = useMemo(() => buildExternalCopyablePrompt(params), [params]);

  const handleFetchLiveModels = async () => {
    setLoadingModels(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      const live = await fetchLiveFreeModels();
      setModels(live);
      setInfoMsg(`${live.length} ücretsiz OpenRouter modeli güncel olarak listelendi.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Canlı model listesi çekilemedi.');
    } finally {
      setLoadingModels(false);
    }
  };

  const handleGenerate = async () => {
    setInvalidField(null);
    if (!params.topicOrNotes.trim()) {
      setInvalidField('topic');
      setErrorMsg('Soru üretilecek konu başlığını veya ders özetini yazın.');
      topicRef.current?.focus();
      return;
    }
    if (!settings.openRouterApiKey.trim()) {
      setInvalidField('key');
      setErrorMsg('OpenRouter API anahtarını girin ya da üstten Kopyalanabilir İstem sekmesini kullanın.');
      apiKeyRef.current?.focus();
      return;
    }
    setGenerating(true);
    setErrorMsg('');
    setInfoMsg('');
    setPreviewQuestions([]);
    try {
      const generated = await generateQuestionsWithOpenRouter(
        settings.openRouterApiKey,
        activeModelId,
        params,
      );
      setPreviewQuestions(generated);
      setInfoMsg(`${generated.length} soru şema doğrulamasından geçti. İnceleyip tek tıkla sınava ekleyebilirsiniz.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Soru üretimi tamamlanamadı. Modeli değiştirip tekrar deneyin.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(copyablePrompt);
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 2500);
    } catch {
      setErrorMsg('Panoya otomatik kopyalanamadı. Metin kutusundan seçerek kopyalayabilirsiniz.');
    }
  };

  return (
    <ModalFrame
      title="AI Soru ve Rubrik Asistanı (Ücretsiz OpenRouter BYOK)"
      onClose={onClose}
    >
      <div className="segmented" role="tablist" aria-label="AI Asistan çalışma modu">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'byok'}
          aria-pressed={tab === 'byok'}
          onClick={() => setTab('byok')}
        >
          OpenRouter API (Doğrudan JSON)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'prompt'}
          aria-pressed={tab === 'prompt'}
          onClick={() => setTab('prompt')}
        >
          API Anahtarsız Kopyalanabilir İstem
        </button>
      </div>

      {/* Shared question generation parameters */}
      <div className="section-block" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div className="form-grid-3">
          <div className="field">
            <label htmlFor="ai-subject" className="field-label">Ders</label>
            <input
              id="ai-subject"
              className="input"
              type="text"
              value={params.subject}
              onChange={(e) => setParams((p) => ({ ...p, subject: e.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="ai-grade" className="field-label">Sınıf</label>
            <select
              id="ai-grade"
              className="select"
              value={params.grade}
              onChange={(e) => setParams((p) => ({ ...p, grade: Number(e.target.value) }))}
            >
              {[5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                <option key={g} value={g}>{g}. Sınıf</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="ai-outcome" className="field-label">Kazanım Kodu (isteğe bağlı)</label>
            <input
              id="ai-outcome"
              name="ai-outcome"
              className="input"
              type="text"
              spellCheck={false}
              autoComplete="off"
              value={params.outcomeCode}
              onChange={(e) => setParams((p) => ({ ...p, outcomeCode: e.target.value }))}
              placeholder="MAT.9.1.2"
            />
          </div>
        </div>

        <div className="form-grid-3">
          <div className="field">
            <label htmlFor="ai-type" className="field-label">Soru Türü</label>
            <select
              id="ai-type"
              className="select"
              value={params.questionType}
              onChange={(e) => setParams((p) => ({ ...p, questionType: e.target.value as QuestionType | 'mixed' }))}
            >
              <option value="mixed">Karma Sınav</option>
              <option value="multiple-choice">Çoktan Seçmeli</option>
              <option value="open-ended">Açık Uçlu + Rubrik</option>
              <option value="true-false">Doğru / Yanlış</option>
              <option value="fill-blank">Boşluk Doldurma</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="ai-difficulty" className="field-label">Zorluk</label>
            <select
              id="ai-difficulty"
              className="select"
              value={params.difficulty}
              onChange={(e) => setParams((p) => ({ ...p, difficulty: e.target.value as DifficultyLevel }))}
            >
              <option value="kolay">Kolay</option>
              <option value="orta">Orta</option>
              <option value="zor">Zor / Yeni Nesil</option>
              <option value="karma">Karma</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="ai-count" className="field-label">Adet / Puan / Şık</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '4px' }}>
              <input
                id="ai-count"
                className="input"
                type="number"
                min={1}
                max={15}
                value={params.count}
                aria-label="Üretilecek soru adedi"
                onChange={(e) => setParams((p) => ({ ...p, count: Math.min(15, Math.max(1, Number(e.target.value) || 3)) }))}
              />
              <input
                className="input"
                type="number"
                min={1}
                max={50}
                value={params.pointsEach}
                aria-label="Soru başı puan"
                onChange={(e) => setParams((p) => ({ ...p, pointsEach: Math.max(1, Number(e.target.value) || 10) }))}
              />
              <select
                className="select"
                aria-label="Çoktan seçmeli şık sayısı"
                value={params.optionCount}
                onChange={(e) => setParams((p) => ({ ...p, optionCount: Number(e.target.value) === 5 ? 5 : 4 }))}
              >
                <option value={4}>4 şık</option>
                <option value={5}>5 şık</option>
              </select>
            </div>
          </div>
        </div>

        <div className="field">
          <label htmlFor="ai-topic" className="field-label">Konu, Kazanım veya Ders Özeti</label>
          <textarea
            ref={topicRef}
            id="ai-topic"
            name="ai-topic"
            className="textarea"
            rows={4}
            aria-invalid={invalidField === 'topic'}
            aria-describedby={invalidField === 'topic' ? 'ai-form-error' : undefined}
            value={params.topicOrNotes}
            onChange={(e) => {
              if (invalidField === 'topic') setInvalidField(null);
              setParams((p) => ({ ...p, topicOrNotes: e.target.value }));
            }}
            placeholder="9. sınıf üslü ve köklü ifadeler; günlük yaşam problemi içeren 2 çoktan seçmeli, 2 rubrikli açık uçlu soru…"
          />
        </div>
      </div>

      {tab === 'byok' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div className="notice-box">
            <strong>Gizlilik ve Ücretsiz Model Notu:</strong> API anahtarınız yalnızca kendi tarayıcınızda (localStorage) saklanır, BozkırEdu sunucusuna gönderilmez. OpenRouter ücretsiz (`:free`) modellerinin çalışması için OpenRouter hesabınızda{' '}
            <a href="https://openrouter.ai/settings/privacy" target="_blank" rel="noreferrer">
              openrouter.ai/settings/privacy
            </a>{' '}
            üzerinden ücretsiz uç noktalar için veri paylaşım iznini açık tutmanız gerekebilir. Öğrenci kişisel verisi yapıştırmayın.
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="or-key" className="field-label">OpenRouter API Anahtarı (BYOK)</label>
              <input
                ref={apiKeyRef}
                id="or-key"
                name="openrouter-api-key"
                className="input"
                type="password"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={invalidField === 'key'}
                aria-describedby={invalidField === 'key' ? 'ai-form-error' : undefined}
                value={settings.openRouterApiKey}
                onChange={(e) => {
                  if (invalidField === 'key') setInvalidField(null);
                  onUpdateSettings({ openRouterApiKey: e.target.value });
                }}
                placeholder="sk-or-v1-…"
              />
            </div>

            <div className="field">
              <label htmlFor="or-custom-model" className="field-label">Özel Model ID (isteğe bağlı, seçimi ezer)</label>
              <input
                id="or-custom-model"
                name="openrouter-custom-model"
                className="input"
                type="text"
                spellCheck={false}
                autoComplete="off"
                value={settings.customModelId}
                onChange={(e) => onUpdateSettings({ customModelId: e.target.value })}
                placeholder="meta-llama/llama-3.3-70b-instruct:free"
              />
            </div>
          </div>

          <div className="field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <label htmlFor="or-model" className="field-label">Ücretsiz Model Seçimi</label>
              <button
                type="button"
                className="btn btn-sm"
                disabled={loadingModels}
                onClick={handleFetchLiveModels}
              >
                {loadingModels ? 'Modeller çekiliyor…' : 'Canlı :free Modelleri Yenile'}
              </button>
            </div>
            <select
              id="or-model"
              className="select"
              value={settings.openRouterModel}
              onChange={(e) => onUpdateSettings({ openRouterModel: e.target.value })}
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id} ({m.note})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={generating}
              onClick={handleGenerate}
            >
              {generating ? 'Sorular üretiliyor…' : `Üret (${activeModelId})`}
            </button>
            {!settings.openRouterApiKey.trim() && (
              <span className="helper-text">
                API anahtarınız yoksa üstteki "API Anahtarsız Kopyalanabilir İstem" sekmesini kullanabilirsiniz.
              </span>
            )}
          </div>

          {errorMsg && (
            <div id="ai-form-error" className="notice-box err" role="alert">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="notice-box ok" role="status">
              {infoMsg}
            </div>
          )}

          {previewQuestions.length > 0 && (
            <div className="section-block" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div className="section-head" style={{ marginBottom: 0 }}>
                <strong>Üretilen Sorular ({previewQuestions.length})</strong>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => {
                    onAddQuestions(previewQuestions);
                    onClose();
                  }}
                >
                  Hepsini Sınava Ekle
                </button>
              </div>
              <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {previewQuestions.map((q, idx) => (
                  <li key={q.id} style={{ fontSize: '12.5px' }}>
                    <strong>
                      {idx + 1}. [{QUESTION_TYPE_LABELS[q.type]} · {q.points}p]
                    </strong>{' '}
                    {q.text} (Yanıt: {getQuestionAnswerLabel(q)})
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <p className="helper-text">
            API anahtarı gerekmeden aşağıdaki istemi kopyalayıp istediğiniz yapay zekâ sohbetine yapıştırın. Aldığınız çıktıyı "Hızlı İçe Aktar" penceresine yapıştırdığınızda tüm sorular tek tıkla kartlara dönüşür.
          </p>
          <div className="field">
            <label htmlFor="copy-prompt-box" className="field-label">Kopyalanabilir AI İstemi</label>
            <textarea
              id="copy-prompt-box"
              className="textarea"
              rows={9}
              readOnly
              value={copyablePrompt}
            />
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" className="btn btn-primary" onClick={handleCopyPrompt}>
              {copiedPrompt ? 'İstem Panoya Kopyalandı' : 'İstemi Kopyala'}
            </button>
          </div>
        </div>
      )}
    </ModalFrame>
  );
}
