const PREFIX = "vibe-account:v1:";

/**
 * localStorage can be unavailable (private mode, disabled cookies) and it can
 * reject a write when the ~5MB quota is full — which is easy to hit once a few
 * photos are stored as data URLs. Both used to be swallowed silently, so the UI
 * happily said "saved" while nothing reached the disk. Callers can now react.
 */

export class StorageError extends Error {
  readonly kind: "quota" | "unavailable";
  /** True when a global handler already told the user about it. */
  reported = false;
  constructor(kind: "quota" | "unavailable", message: string) {
    super(message);
    this.name = "StorageError";
    this.kind = kind;
  }
}

/**
 * A failed write must never be silent: the UI would say "记好了" while nothing
 * reached the disk. The app registers a toast here once, at startup; callers
 * that also catch can skip re-reporting via `isReportedStorageError`.
 */
let errorHandler: ((err: StorageError) => void) | null = null;

export function setStorageErrorHandler(handler: ((err: StorageError) => void) | null): void {
  errorHandler = handler;
}

export function isReportedStorageError(err: unknown): boolean {
  return err instanceof StorageError && err.reported;
}

function report(err: StorageError): StorageError {
  if (errorHandler) {
    err.reported = true;
    try {
      errorHandler(err);
    } catch {
      /* a broken handler must not mask the original failure */
    }
  }
  return err;
}

function isQuotaError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  // Chrome/Safari/Firefox all use different names for the same condition.
  return (
    err.name === "QuotaExceededError" ||
    err.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    /quota/i.test(err.message)
  );
}

type Store = {
  readonly length: number;
  key(i: number): string | null;
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
};

let storage: Store | null | undefined;

function backend(): Store | null {
  if (storage !== undefined) return storage;
  try {
    // Touching localStorage can throw in locked-down contexts.
    storage = typeof localStorage === "undefined" ? null : localStorage;
    if (storage) storage.getItem(PREFIX + "__probe");
  } catch {
    storage = null;
  }
  return storage;
}

export function storageAvailable(): boolean {
  return backend() !== null;
}

function read<T>(key: string, fallback: T): T {
  const store = backend();
  if (!store) return fallback;
  try {
    const raw = store.getItem(PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  const store = backend();
  if (!store) {
    throw report(
      new StorageError("unavailable", "这个浏览器不让写本地存储，数据只留在当前页面里")
    );
  }
  try {
    store.setItem(PREFIX + key, JSON.stringify(value));
  } catch (err) {
    if (isQuotaError(err)) {
      throw report(
        new StorageError("quota", "本机存储空间满了，先导出备份、再删掉一些贴册或图片")
      );
    }
    throw report(
      new StorageError("unavailable", err instanceof Error ? err.message : "本地存储写入失败")
    );
  }
}

export function genId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function loadCollection<T>(name: string): T[] {
  return read<T[]>(name, []);
}

export function saveCollection<T>(name: string, rows: T[]): void {
  write(name, rows);
}

export function readKey<T>(key: string, fallback: T): T {
  return read<T>(key, fallback);
}

export function writeKey<T>(key: string, value: T): void {
  write(key, value);
}

export function removeKey(key: string): void {
  try {
    backend()?.removeItem(PREFIX + key);
  } catch {
    /* ignore */
  }
}

export function clearCollections(names: string[]): void {
  const store = backend();
  if (!store) return;
  for (const name of names) {
    try {
      store.removeItem(PREFIX + name);
    } catch {
      /* ignore */
    }
  }
}

/** Rough byte-ish estimate of what we occupy, for the storage meter in Settings. */
export function usedBytes(): number {
  const store = backend();
  if (!store) return 0;
  let total = 0;
  try {
    for (let i = 0; i < store.length; i += 1) {
      const key = store.key(i);
      if (!key || !key.startsWith(PREFIX)) continue;
      const value = store.getItem(key) || "";
      total += key.length + value.length;
    }
  } catch {
    return total;
  }
  return total * 2; // UTF-16 code units → bytes
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
