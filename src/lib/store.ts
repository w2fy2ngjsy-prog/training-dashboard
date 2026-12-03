import { useSyncExternalStore } from "react";
import { DEFAULT_WEEK, defaultSettings, emptyDB, GARMIN_PLAN_FROM, HM_GOAL, REBUILD_PLAN_START, SCHEMA_VERSION } from "../data/defaults";
import type { DB, Goal, Log, Pause, PlanVersion, WeekTemplate } from "../types";
import { hasV1Data, migrateV1, readV1FromStorage } from "./migrateV1";

export const DB_KEY = "tdv2:data";

/** Schema upgrades: MIGRATIONS[n] turns version n into n+1. */
const MIGRATIONS: Record<number, (db: DB) => DB> = {
  1: (d) => ({ ...d, schemaVersion: 2, settings: { ...d.settings, planStartDate: d.settings.planStartDate ?? REBUILD_PLAN_START } }),
  2: upgradeToV3,
};

/**
 * v3: the single weekly template becomes dated plan versions (old template kept
 * for earlier weeks, Garmin Coach week from GARMIN_PLAN_FROM), away periods
 * become gym pauses, and the half-marathon goal moves to 1:55 on 25 Mar 2027.
 */
function upgradeToV3(d: DB): DB {
  const old = d.settings as DB["settings"] & {
    weekTemplate?: WeekTemplate;
    awayPeriods?: { id: string; start: string; end: string; label?: string }[];
  };
  const { weekTemplate, awayPeriods, ...rest } = old;
  // Prehab is automatic now, so it leaves the template.
  const strip = (w: WeekTemplate): WeekTemplate =>
    Object.fromEntries(Object.entries(w).map(([k, v]) => [k, (v ?? []).filter((s) => s.kind !== "prehab")]));
  const planVersions: PlanVersion[] = weekTemplate
    ? [
        { id: "plan-v2", from: "0000-01-01", week: strip(weekTemplate) },
        { id: "plan-garmin", from: GARMIN_PLAN_FROM, week: DEFAULT_WEEK },
      ]
    : rest.planVersions;
  const pauses: Pause[] = [
    ...(rest.pauses ?? []),
    ...(awayPeriods ?? []).map((p): Pause => ({ id: p.id, what: "gym", start: p.start, end: p.end, label: p.label })),
  ];
  const goals = rest.goals.map((g): Goal =>
    g.id === "goal-hm"
      ? { ...g, ...HM_GOAL, name: g.name === "Half marathon sub-2:00" ? "Half marathon 1:55" : g.name }
      : g,
  );
  return { ...d, schemaVersion: 3, settings: { ...rest, planVersions, pauses, goals, overrides: rest.overrides ?? [] } };
}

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
    if (raw) {
      const parsed = JSON.parse(raw);
      db = normalize(parsed);
      const from = typeof parsed?.schemaVersion === "number" ? parsed.schemaVersion : SCHEMA_VERSION;
      if (from < SCHEMA_VERSION) {
        // Keep the pre-upgrade data once, then save the upgraded shape.
        const backupKey = `${DB_KEY}:pre-v${SCHEMA_VERSION}`;
        if (!localStorage.getItem(backupKey)) localStorage.setItem(backupKey, raw);
        persist(db);
      }
    }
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
