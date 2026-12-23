/**
 * Progress and drafts, stored on the device only (IndexedDB, with a localStorage fallback).
 * Nothing is synced anywhere: there is no account in the first version.
 */

export interface ProblemProgress {
  draft: string;
  /** The verdict of the last completed check of the current content version. */
  verdict?: string;
  /** The exact draft that verdict belongs to; a later edit makes the success a previous result. */
  checkedAnswer?: string;
  contentVersion?: number;
  hintsViewed: number;
  answerViewed: boolean;
  updatedAt: number;
}

export interface ProgressFile {
  schema: 1;
  exportedAt: string;
  problems: Record<string, ProblemProgress>;
}

export interface Settings {
  lang: "ja" | "en";
  fontScale: number;
  editorMode: "rich" | "plain";
  autoCheck: boolean;
  lastProblemId?: string;
}

const DB_NAME = "lean-tour";
const STORE = "kv";
const PROGRESS_KEY = "progress-v1";
const SETTINGS_KEY = "settings-v1";

function openDb(): Promise<IDBDatabase | undefined> {
  return new Promise((resolve) => {
    if (typeof indexedDB === "undefined") return resolve(undefined);
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, { keyPath: "key" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(undefined);
  });
}

async function kvGet<T>(key: string): Promise<T | undefined> {
  const db = await openDb();
  if (!db) {
    try {
      const raw = localStorage.getItem(`lt:${key}`);
      return raw ? (JSON.parse(raw) as T) : undefined;
    } catch {
      return undefined;
    }
  }
  return new Promise((resolve) => {
    const tx = db.transaction(STORE, "readonly").objectStore(STORE).get(key);
    tx.onsuccess = () => resolve((tx.result as { value: T } | undefined)?.value);
    tx.onerror = () => resolve(undefined);
  });
}

async function kvSet(key: string, value: unknown): Promise<void> {
  const db = await openDb();
  if (!db) {
    try {
      localStorage.setItem(`lt:${key}`, JSON.stringify(value));
    } catch {
      // storage full or unavailable: the draft simply is not kept
    }
    return;
  }
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, "readwrite").objectStore(STORE).put({ key, value });
    tx.onsuccess = () => resolve();
    tx.onerror = () => resolve();
  });
}

export const loadProgress = () =>
  kvGet<Record<string, ProblemProgress>>(PROGRESS_KEY).then((p) => p ?? {});
export const saveProgress = (p: Record<string, ProblemProgress>) => kvSet(PROGRESS_KEY, p);
export const loadSettings = () => kvGet<Settings>(SETTINGS_KEY);
export const saveSettings = (s: Settings) => kvSet(SETTINGS_KEY, s);

export function toExportFile(progress: Record<string, ProblemProgress>): ProgressFile {
  return { schema: 1, exportedAt: new Date().toISOString(), problems: progress };
}

export function fromExportFile(raw: unknown): Record<string, ProblemProgress> {
  if (typeof raw !== "object" || raw === null) throw new Error("not an object");
  const file = raw as Partial<ProgressFile>;
  if (file.schema !== 1 || typeof file.problems !== "object" || file.problems === null) {
    throw new Error("unexpected shape");
  }
  const out: Record<string, ProblemProgress> = {};
  for (const [id, entry] of Object.entries(file.problems)) {
    const e = entry as Partial<ProblemProgress>;
    if (typeof e?.draft !== "string") continue;
    out[id] = {
      draft: e.draft,
      verdict: typeof e.verdict === "string" ? e.verdict : undefined,
      checkedAnswer: typeof e.checkedAnswer === "string" ? e.checkedAnswer : undefined,
      contentVersion: typeof e.contentVersion === "number" ? e.contentVersion : undefined,
      hintsViewed: Number.isFinite(e.hintsViewed) ? Math.max(0, Math.floor(e.hintsViewed!)) : 0,
      answerViewed: e.answerViewed === true,
      updatedAt: Number.isFinite(e.updatedAt) ? e.updatedAt! : 0,
    };
  }
  return out;
}
