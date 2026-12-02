import { useSyncExternalStore } from "react";
import { defaultSettings, emptyDB, REBUILD_PLAN_START, SCHEMA_VERSION } from "../data/defaults";
import type { DB, Log } from "../types";
import { hasV1Data, migrateV1, readV1FromStorage } from "./migrateV1";

export const DB_KEY = "tdv2:data";

/** Schema upgrades: MIGRATIONS[n] turns version n into n+1. */
const MIGRATIONS: Record<number, (db: DB) => DB> = {
  1: (d) => ({ ...d, schemaVersion: 2, settings: { ...d.settings, planStartDate: d.settings.planStartDate ?? REBUILD_PLAN_START } }),
};

function upgrade(db: DB): DB {
  let d = db;
  while (d.schemaVersion < SCHEMA_VERSION) {
    const step = MIGRATIONS[d.schemaVersion];
    d = step ? step(d) : { ...d, schemaVersion: d.schemaVersion + 1 };
  }
  return d;
}

/** Fill in anything missing so older/partial data never crashes the UI. */
export function normalize(input: Partial<DB>): DB {
  const base = emptyDB();
  return upgrade({
    schemaVersion: typeof input.schemaVersion === "number" ? input.schemaVersion : SCHEMA_VERSION,
    logs: Array.isArray(input.logs) ? input.logs : [],
    settings: { ...defaultSettings(), ...(input.settings ?? {}) },
    meta: { ...base.meta, ...(input.meta ?? {}) },
  });
}

/** Merge logs by id; incoming wins. */
export const mergeLogs = (current: Log[], incoming: Log[]): Log[] => {
  const map = new Map(current.map((l) => [l.id, l]));
  incoming.forEach((l) => map.set(l.id, l));
  return [...map.values()];
};

function load(): DB {
  let db: DB | null = null;
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) db = normalize(JSON.parse(raw));
  } catch { /* fall through to a fresh DB; the raw string stays untouched */ }
  const fresh = !db;
  db ??= emptyDB();

  if (!db.meta.migratedFromV1At) {
    const v1 = readV1FromStorage();
    if (hasV1Data(v1)) {
      const m = migrateV1(v1);
      db = {
        ...db,
        logs: mergeLogs(db.logs, m.logs),
        settings: { ...db.settings, weightGoal: db.settings.weightGoal ?? m.weightGoal },
        meta: { ...db.meta, migratedFromV1At: Date.now(), v1Counts: m.counts },
      };
      persist(db);
    } else if (fresh) {
      persist(db);
    }
  }
  return db;
}

function persist(db: DB) {
  try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (e) { console.error("Save failed", e); }
}

let state: DB = load();
const listeners = new Set<() => void>();

export const getDB = () => state;

export function setDB(next: DB | ((db: DB) => DB)) {
  state = typeof next === "function" ? next(state) : next;
  persist(state);
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };

export function useDB<T>(select: (db: DB) => T): T {
  return useSyncExternalStore(subscribe, () => select(state));
}

// Ask the browser not to evict our data under storage pressure.
try { navigator.storage?.persist?.(); } catch { /* not supported */ }
