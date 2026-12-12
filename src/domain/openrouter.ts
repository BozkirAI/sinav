import type { Question, QuestionType, RubricItem } from './types';
import { createId, OPTION_LETTERS } from './scoring';

export interface OpenRouterModelOption {
  id: string;
  label: string;
  note: string;
}

export const BUILTIN_FREE_MODELS: OpenRouterModelOption[] = [
  {
    id: 'openrouter/free',
    label: 'openrouter/free',
    note: 'Varsayılan · Otomatik Ücretsiz Yönlendirici',
  },
  {
    id: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    label: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    note: 'Zorlu sayısal ve yeni nesil sorular için',
  },
  {
    id: 'google/gemma-4-31b-it:free',
    label: 'google/gemma-4-31b-it:free',
    note: 'Türkçe dil ve sözel dersler için',
  },
  {
    id: 'google/gemma-4-26b-a4b-it:free',
    label: 'google/gemma-4-26b-a4b-it:free',
    note: 'Hızlı üretim',
  },
  {
    id: 'nvidia/nemotron-3.5-lightning:free',
    label: 'nvidia/nemotron-3.5-lightning:free',
    note: 'Seri taslak',
  },
];

export type DifficultyLevel = 'kolay' | 'orta' | 'zor' | 'karma';

export interface AiGenerationParams {
  subject: string;
  grade: number;
  topicOrNotes: string;
  outcomeCode: string;
  questionType: QuestionType | 'mixed';
  count: number;
  pointsEach: number;
  difficulty: DifficultyLevel;
  optionCount: 4 | 5;
}

const TYPE_TR_MAP: Record<AiGenerationParams['questionType'], string> = {
  'multiple-choice': 'Çoktan Seçmeli',
  'open-ended': 'Açık Uçlu (Adım Adım Rubrikli)',
  'true-false': 'Doğru / Yanlış',
  'fill-blank': 'Boşluk Doldurma',
  mixed: 'Karma (Çoktan Seçmeli + Açık Uçlu + Doğru/Yanlış + Boşluk Doldurma)',
};

export function buildExternalCopyablePrompt(params: AiGenerationParams): string {
  const outcomeLine = params.outcomeCode.trim()
    ? `Kazanım kodu: ${params.outcomeCode.trim()}`
    : 'Kazanım kodu: Konuya uygun kısa bir MEB kazanım kodu öner.';

  return [
    `Türkiye MEB müfredatına uygun, ${params.grade}. sınıf ${params.subject} dersi için özgün yazılı sınav soruları hazırla.`,
    `Konu / Ders özeti: ${params.topicOrNotes.trim() || 'Genel dönem tekrarı'}`,
    outcomeLine,
    `Soru sayısı: ${params.count} adet | Soru türü: ${TYPE_TR_MAP[params.questionType]} | Zorluk: ${params.difficulty} | Soru başı puan: ${params.pointsEach}`,
    '',
    'Çıktıyı aşağıdaki düz metin biçiminde ver (her soru numaralı olsun, başka giriş/kapanış açıklaması ekleme):',
    `1. [Soru metni] (${params.pointsEach} puan) [${params.outcomeCode.trim() || 'KAZANIM.1'}]`,
    params.questionType === 'open-ended'
      ? 'Rubrik:\n- Adım 1 açıklaması (5 puan)\n- Adım 2 açıklaması (5 puan)'
      : `A) Birinci seçenek\nB) İkinci seçenek\nC) Üçüncü seçenek\nD) Dördüncü seçenek${params.optionCount === 5 ? '\nE) Beşinci seçenek' : ''}\nCevap: B`,
  ].join('\n');
}

export function buildOpenRouterMessages(params: AiGenerationParams): Array<{ role: 'system' | 'user'; content: string }> {
  const systemPrompt = [
    'Sen Türkiye MEB ortaokul ve lise müfredatına hakim bir ölçme ve değerlendirme uzmanısın.',
    'Sadece geçerli bir JSON nesnesi döndür. Markdown kod bloğu, açıklama veya fazladan metin yazma.',
    'JSON şeması:',
    '{"questions":[{"type":"multiple-choice"|"open-ended"|"true-false"|"fill-blank","text":"string","points":number,"outcomeCode":"string","options":["..."],"correctOptionIndex":0,"correctBoolean":true,"blankAnswer":"string","answerLines":4,"rubric":[{"criterion":"string","points":number}]}]}',
    'Kurallar:',
    '- Tüm sorular Türkçe, açık, hatasız ve özgün olmalı.',
    '- multiple-choice için options dizisi istenen şık sayısında olmalı, şık metinlerinin başına "A)" gibi harf ekleme, correctOptionIndex 0 tabanlı olmalı.',
    '- open-ended için rubric dizisi puan toplamı sorunun points değerine eşit olan en az 2 somut değerlendirme ölçütü içermeli.',
    '- fill-blank için soru metninde ".........." boşluğu bulunmalı ve blankAnswer doğru kelime/ifadeyi içermeli.',
  ].join('\n');

  const userPrompt = [
    `Ders: ${params.subject}`,
    `Sınıf: ${params.grade}. Sınıf`,
    `Soru Türü: ${TYPE_TR_MAP[params.questionType]}`,
    `Soru Adedi: ${params.count}`,
    `Soru Başı Puan: ${params.pointsEach}`,
    `Zorluk: ${params.difficulty}`,
    `Şık Sayısı (çoktan seçmeli ise): ${params.optionCount}`,
    params.outcomeCode.trim() ? `Kazanım Kodu: ${params.outcomeCode.trim()}` : '',
    `Konu veya Ders Özeti:\n${params.topicOrNotes.trim()}`,
  ]
    .filter(Boolean)
    .join('\n');

  return [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    return fenceMatch[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const firstBracket = trimmed.indexOf('[');
  let start = -1;
  if (firstBrace >= 0 && firstBracket >= 0) {
    start = Math.min(firstBrace, firstBracket);
  } else {
    start = Math.max(firstBrace, firstBracket);
  }
  if (start > 0) {
    const endBrace = trimmed.lastIndexOf('}');
    const endBracket = trimmed.lastIndexOf(']');
    const end = Math.max(endBrace, endBracket);
    if (end > start) {
      return trimmed.slice(start, end + 1);
    }
  }
  return trimmed;
}

function parseLetterToIndex(value: unknown, maxLen: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.min(Math.max(0, Math.trunc(value)), maxLen - 1);
  }
  if (typeof value === 'string') {
    const m = value.trim().toUpperCase().match(/^([A-E])/);
    if (m) {
      const idx = OPTION_LETTERS.indexOf(m[1] as (typeof OPTION_LETTERS)[number]);
      if (idx >= 0 && idx < maxLen) return idx;
    }
    const asNum = Number(value);
    if (Number.isFinite(asNum)) {
      return Math.min(Math.max(0, Math.trunc(asNum)), maxLen - 1);
    }
  }
  return 0;
}

function normalizeAiQuestion(raw: unknown, fallbackPoints: number, fallbackOptionCount: 4 | 5): Question | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const obj = raw as Record<string, unknown>;
  const text = typeof obj.text === 'string' ? obj.text.trim() : '';
  if (!text) return null;

  const rawType = typeof obj.type === 'string' ? obj.type.trim().toLowerCase() : 'multiple-choice';
  const points =
    typeof obj.points === 'number' && Number.isFinite(obj.points) && obj.points > 0
      ? Math.min(100, Math.round(obj.points))
      : fallbackPoints;
  const outcomeCode = typeof obj.outcomeCode === 'string' ? obj.outcomeCode.trim() : '';

  if (rawType === 'multiple-choice' || rawType === 'mcq' || Array.isArray(obj.options)) {
    const rawOptions = Array.isArray(obj.options)
      ? obj.options
          .map((opt) => String(opt ?? '').replace(/^[A-Ea-e]\s*[).:\-]\s*/, '').trim())
          .filter(Boolean)
          .slice(0, 5)
      : [];

    if (rawOptions.length >= 2) {
      while (rawOptions.length < fallbackOptionCount) {
        rawOptions.push('Seçenek düzenlenmeli');
      }
      return {
        id: createId('q'),
        type: 'multiple-choice',
        text,
        points,
        outcomeCode,
        options: rawOptions,
        correctOptionIndex: parseLetterToIndex(
          obj.correctOptionIndex ?? obj.correctAnswer ?? obj.answer,
          rawOptions.length,
        ),
      };
    }
  }

  if (rawType === 'true-false' || rawType === 'tf') {
    const boolVal =
      typeof obj.correctBoolean === 'boolean'
        ? obj.correctBoolean
        : typeof obj.answer === 'string'
          ? !/^(y|yanl|false)/i.test(obj.answer.trim())
          : true;
    return {
      id: createId('q'),
      type: 'true-false',
      text,
      points,
      outcomeCode,
      correctBoolean: boolVal,
    };
  }

  if (rawType === 'fill-blank' || rawType === 'blank') {
    return {
      id: createId('q'),
      type: 'fill-blank',
      text,
      points,
      outcomeCode,
      blankAnswer: String(obj.blankAnswer ?? obj.answer ?? '').trim(),
    };
  }

  const rawRubric = Array.isArray(obj.rubric) ? obj.rubric : [];
  const rubric: RubricItem[] = rawRubric
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map((item) => ({
      id: createId('rub'),
      criterion: String(item.criterion ?? item.step ?? item.description ?? '').trim() || 'Değerlendirme ölçütü',
      points:
        typeof item.points === 'number' && Number.isFinite(item.points) && item.points >= 0
          ? Math.round(item.points)
          : Math.max(1, Math.round(points / Math.max(1, rawRubric.length))),
    }));

  if (rubric.length === 0) {
    rubric.push({
      id: createId('rub'),
      criterion: 'Sorunun çözüm adımlarını ve sonucunu doğru biçimde açıklar',
      points,
    });
  }

  return {
    id: createId('q'),
    type: 'open-ended',
    text,
    points,
    outcomeCode,
    answerLines:
      typeof obj.answerLines === 'number' && Number.isFinite(obj.answerLines)
        ? Math.min(12, Math.max(2, Math.trunc(obj.answerLines)))
        : 4,
    rubric,
  };
}

export function parseAiQuestionsJson(
  rawContent: string,
  fallbackPoints = 10,
  fallbackOptionCount: 4 | 5 = 4,
): Question[] {
  const cleaned = stripJsonFences(rawContent);
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error('Model geçerli JSON döndürmedi. Başka bir ücretsiz model seçin veya istemi kopyalayıp Hızlı İçe Aktar ile ekleyin.');
  }

  const list = Array.isArray(parsed)
    ? parsed
    : typeof parsed === 'object' && parsed !== null && Array.isArray((parsed as Record<string, unknown>).questions)
      ? ((parsed as Record<string, unknown>).questions as unknown[])
      : null;

  if (!list || list.length === 0) {
    throw new Error('JSON yanıtında "questions" listesi bulunamadı.');
  }

  const questions = list
    .map((item) => normalizeAiQuestion(item, fallbackPoints, fallbackOptionCount))
    .filter((q): q is Question => q !== null);

  if (questions.length === 0) {
    throw new Error('Üretilen sorular şema doğrulamasından geçemedi.');
  }

  return questions;
}

export async function fetchLiveFreeModels(signal?: AbortSignal): Promise<OpenRouterModelOption[]> {
  const response = await fetch('https://openrouter.ai/api/v1/models', {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    throw new Error(`Model listesi alınamadı (HTTP ${response.status}).`);
  }

  const json = (await response.json()) as {
    data?: Array<{
      id?: string;
      name?: string;
      pricing?: { prompt?: string; completion?: string };
    }>;
  };

  const rows = Array.isArray(json.data) ? json.data : [];
  const freeModels: OpenRouterModelOption[] = rows
    .filter((m) => {
      const id = m.id ?? '';
      const isZeroPrice = m.pricing?.prompt === '0' && m.pricing?.completion === '0';
      return id.endsWith(':free') || id === 'openrouter/free' || isZeroPrice;
    })
    .map((m) => ({
      id: m.id!,
      label: m.id!,
      note: m.name ? `${m.name} (Canlı ücretsiz)` : 'Canlı ücretsiz model',
    }));

  const seen = new Set(BUILTIN_FREE_MODELS.map((m) => m.id));
  const merged = [...BUILTIN_FREE_MODELS];
  for (const model of freeModels) {
    if (!seen.has(model.id)) {
      seen.add(model.id);
      merged.push(model);
    }
  }
  return merged;
}

export async function generateQuestionsWithOpenRouter(
  apiKey: string,
  modelId: string,
  params: AiGenerationParams,
  signal?: AbortSignal,
): Promise<Question[]> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('OpenRouter API anahtarı girilmedi.');
  }

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cleanKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://sinav.bozkiredu.org',
      'X-Title': 'BozkirEdu Sinav Studyosu',
    },
    body: JSON.stringify({
      model: modelId.trim() || 'openrouter/free',
      messages: buildOpenRouterMessages(params),
      temperature: 0.4,
    }),
    signal,
  });

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const errBody = (await response.json()) as { error?: { message?: string } };
      if (errBody.error?.message) {
        detail = errBody.error.message;
      }
    } catch {
      // keep status code
    }
    if (response.status === 404 || /data policy|privacy/i.test(detail)) {
      throw new Error(
        `OpenRouter ücretsiz model gizlilik ayarı gerekli olabilir (openrouter.ai/settings/privacy). Sunucu yanıtı: ${detail}`,
      );
    }
    throw new Error(`OpenRouter isteği başarısız: ${detail}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('Model boş yanıt döndürdü. Tekrar deneyin veya başka bir ücretsiz model seçin.');
  }

  return parseAiQuestionsJson(content, params.pointsEach, params.optionCount);
}
