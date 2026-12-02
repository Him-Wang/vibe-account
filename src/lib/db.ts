import { genId, loadCollection, saveCollection } from "./storage";

export interface Row {
  _id: string;
}

export interface Collection<T extends Row> {
  all(): T[];
  write(rows: T[]): void;
  get(id: string): T | undefined;
  insert(data: Omit<T, "_id">, prefix?: string): T;
  patch(id: string, patch: Partial<T>): T | undefined;
  remove(id: string): void;
  /** Called after any write, in this tab or another one. */
  subscribe(listener: () => void): () => void;
}

/**
 * localStorage backed collection.
 *
 * Every mutation re-reads the current rows, applies the change, then checks a
 * revision counter immediately before writing. If another tab wrote in
 * between, the mutation is retried against the newer snapshot instead of
 * clobbering it. This is not a real transaction (localStorage has no CAS), but
 * it shrinks the lost-update window from "however long the caller held the
 * array" to zero-async-work, and makes two tabs editing different rows safe.
 */
const META_SUFFIX = "__rev";

const listeners = new Map<string, Set<() => void>>();
let storageHooked = false;

function hookStorageEvents() {
  if (storageHooked || typeof window === "undefined") return;
  storageHooked = true;
  window.addEventListener("storage", (event) => {
    if (!event.key || !event.key.startsWith("vibe-account:v1:")) return;
    const name = event.key.slice("vibe-account:v1:".length);
    if (name.endsWith(META_SUFFIX)) return;
    listeners.get(name)?.forEach((l) => l());
  });
}

function revKey(name: string): string {
  return name + META_SUFFIX;
}

function readRev(name: string): number {
  try {
    const raw = localStorage.getItem("vibe-account:v1:" + revKey(name));
    const n = raw ? Number(raw) : 0;
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

function bumpRev(name: string, next: number): void {
  try {
    localStorage.setItem("vibe-account:v1:" + revKey(name), String(next));
  } catch {
    /* revision is advisory — a failed bump only weakens retry detection */
  }
}

export function collection<T extends Row>(name: string): Collection<T> {
  const all = () => loadCollection<T>(name);

  const write = (rows: T[]) => {
    saveCollection(name, rows);
    bumpRev(name, readRev(name) + 1);
    notify();
  };

  function notify() {
    listeners.get(name)?.forEach((l) => l());
  }

  /**
   * Read → transform → write, retrying if another tab committed in between.
   * `transform` may mutate the array it receives.
   */
  function mutate<R>(transform: (rows: T[]) => R): R {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const before = readRev(name);
      const rows = all();
      const out = transform(rows);
      if (readRev(name) !== before) {
        // Another tab wrote while we held the snapshot — redo on fresh rows.
        continue;
      }
      saveCollection(name, rows);
      bumpRev(name, before + 1);
      notify();
      return out;
    }
    throw new Error("保存没成功，另一个标签页正在同时修改，请再试一次");
  }

  hookStorageEvents();

  return {
    all,
    write,
    get: (id) => all().find((r) => r._id === id),
    insert(data, prefix = "") {
      const row = { ...data, _id: prefix + genId() } as T;
      mutate((rows) => {
        rows.push(row);
        return row;
      });
      return row;
    },
    patch(id, patch) {
      return mutate((rows) => {
        const i = rows.findIndex((r) => r._id === id);
        if (i < 0) return undefined;
        rows[i] = { ...rows[i], ...patch };
        return rows[i];
      });
    },
    remove(id) {
      mutate((rows) => {
        const i = rows.findIndex((r) => r._id === id);
        if (i >= 0) rows.splice(i, 1);
      });
    },
    subscribe(listener) {
      hookStorageEvents();
      let set = listeners.get(name);
      if (!set) {
        set = new Set();
        listeners.set(name, set);
      }
      set.add(listener);
      return () => {
        set?.delete(listener);
      };
    },
  };
}
