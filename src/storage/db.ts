import type { A4SheetPage, AppSettings, ExamDraft, Question } from '../domain/types';

const DB_NAME = 'bozkiredu-sinav-db';
const DB_VERSION = 2;
const STORE_DRAFTS = 'drafts';
const STORE_BANK = 'questionBank';
const STORE_A4_SHEETS = 'a4Sheets';

export const SETTINGS_KEY = 'bozkiredu_sinav_settings_v1';
export const ACTIVE_DRAFT_KEY = 'bozkiredu_sinav_active_draft_v1';
const FALLBACK_DRAFTS_KEY = 'bozkiredu_sinav_drafts_fallback_v1';
const FALLBACK_BANK_KEY = 'bozkiredu_sinav_bank_fallback_v1';
const FALLBACK_A4_SHEETS_KEY = 'bozkiredu_sinav_a4_sheets_fallback_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'pure-white',
  lowRamMode: false,
  openRouterApiKey: '',
  openRouterModel: 'openrouter/free',
  customModelId: '',
};

export function loadSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      theme: parsed.theme ?? DEFAULT_SETTINGS.theme,
      lowRamMode: Boolean(parsed.lowRamMode),
      openRouterApiKey: typeof parsed.openRouterApiKey === 'string' ? parsed.openRouterApiKey : '',
      openRouterModel:
        typeof parsed.openRouterModel === 'string' && parsed.openRouterModel.trim()
          ? parsed.openRouterModel
          : DEFAULT_SETTINGS.openRouterModel,
      customModelId: typeof parsed.customModelId === 'string' ? parsed.customModelId : '',
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadActiveDraftId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_DRAFT_KEY);
  } catch {
    return null;
  }
}

export function saveActiveDraftId(id: string): void {
  try {
    window.localStorage.setItem(ACTIVE_DRAFT_KEY, id);
  } catch {
    // Ignore
  }
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_DRAFTS)) {
          db.createObjectStore(STORE_DRAFTS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_BANK)) {
          db.createObjectStore(STORE_BANK, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_A4_SHEETS)) {
          db.createObjectStore(STORE_A4_SHEETS, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readStoreAll<T>(storeName: string, fallbackKey: string): Promise<T[]> {
  const db = await openDatabase();
  if (!db) {
    try {
      const raw = window.localStorage.getItem(fallbackKey);
      return raw ? (JSON.parse(raw) as T[]) : [];
    } catch {
      return [];
    }
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => {
        db.close();
        resolve((req.result as T[]) ?? []);
      };
      req.onerror = () => {
        db.close();
        resolve([]);
      };
    } catch {
      db.close();
      resolve([]);
    }
  });
}

async function replaceStoreAll<T extends { id: string }>(
  storeName: string,
  items: T[],
  fallbackKey: string,
): Promise<void> {
  try {
    window.localStorage.setItem(fallbackKey, JSON.stringify(items));
  } catch {
    // Ignore localStorage fallback failure if quota is small
  }

  const db = await openDatabase();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.clear();
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function loadAllDrafts(): Promise<ExamDraft[]> {
  const drafts = await readStoreAll<ExamDraft>(STORE_DRAFTS, FALLBACK_DRAFTS_KEY);
  return drafts.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
}

export async function persistAllDrafts(drafts: ExamDraft[]): Promise<void> {
  await replaceStoreAll(STORE_DRAFTS, drafts, FALLBACK_DRAFTS_KEY);
}

export async function loadQuestionBank(): Promise<Question[]> {
  return readStoreAll<Question>(STORE_BANK, FALLBACK_BANK_KEY);
}

export async function persistQuestionBank(questions: Question[]): Promise<void> {
  await replaceStoreAll(STORE_BANK, questions, FALLBACK_BANK_KEY);
}

export async function loadA4Sheets(): Promise<A4SheetPage[]> {
  const sheets = await readStoreAll<A4SheetPage>(STORE_A4_SHEETS, FALLBACK_A4_SHEETS_KEY);
  return sheets.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export async function persistA4Sheets(sheets: A4SheetPage[]): Promise<void> {
  await replaceStoreAll(STORE_A4_SHEETS, sheets, FALLBACK_A4_SHEETS_KEY);
}
