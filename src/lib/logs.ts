import { GYM_PLANS } from "../data/gymPlans";
import type { GymLog, GymSet, Log } from "../types";
import { setDB } from "./store";

export const newId = () =>
  (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export function saveLog(log: Log) {
  setDB((d) => {
    const exists = d.logs.some((l) => l.id === log.id);
    const next = { ...log, updatedAt: Date.now() } as Log;
    return { ...d, logs: exists ? d.logs.map((l) => (l.id === log.id ? next : l)) : [...d.logs, next] };
  });
}

export function deleteLog(id: string) {
  setDB((d) => ({ ...d, logs: d.logs.filter((l) => l.id !== id) }));
}

export const byNewest = (a: Log, b: Log) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt;

/** Parse user-typed numbers; accepts "7,5". */
export const parseNum = (s: string): number | null => {
  const n = parseFloat(s.replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

// ── Gym helpers ──────────────────────────────────────────────

/** Estimated 1-rep max (Epley). */
export const e1rm = ({ kg, reps }: GymSet): number =>
  reps <= 0 ? 0 : reps === 1 ? kg : kg * (1 + reps / 30);

export const volume = (sets: GymSet[]) => sets.reduce((a, s) => a + s.kg * s.reps, 0);

const gymLogs = (logs: Log[]) => logs.filter((l): l is GymLog => l.type === "gym").sort(byNewest);

/** Sets from the most recent session (other than `excludeId`) that included this exercise. */
export function previousSets(logs: Log[], name: string, excludeId?: string): GymSet[] {
  for (const g of gymLogs(logs)) {
    if (g.id === excludeId) continue;
    const ex = g.exercises.find((e) => e.name === name);
    if (ex?.sets.length) return ex.sets;
  }
  return [];
}

/** Best previous performance for PR detection. */
export function bestBefore(logs: Log[], name: string, excludeId?: string) {
  let best = 0, bodyweightReps = 0;
  for (const g of gymLogs(logs)) {
    if (g.id === excludeId) continue;
    for (const s of g.exercises.find((e) => e.name === name)?.sets ?? []) {
      best = Math.max(best, e1rm(s));
      if (s.kg === 0) bodyweightReps = Math.max(bodyweightReps, s.reps);
    }
  }
  return { best, bodyweightReps };
}

export const isPR = (s: GymSet, prev: { best: number; bodyweightReps: number }, hasHistory: boolean) =>
  hasHistory && (s.kg > 0 ? e1rm(s) > prev.best + 0.01 : s.reps > prev.bodyweightReps);

/** "1 warm-up + 4×10" → 4, "3×12 ea" → 3. */
export const plannedSetCount = (spec: string): number => {
  const m = spec.match(/(\d+)\s*×/g);
  const last = m?.at(-1);
  return last ? Math.min(8, parseInt(last)) : 3;
};

export function lastDoneByPlan(logs: Log[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const g of gymLogs(logs)) {
    const key = g.plan ?? Object.keys(GYM_PLANS).find((k) => GYM_PLANS[k].split === g.split && GYM_PLANS[k].variant === (g.variant ?? "A"));
    if (key && !out[key]) out[key] = g.date;
  }
  return out;
}

export function knownExercises(logs: Log[]): string[] {
  const set = new Set<string>();
  Object.values(GYM_PLANS).forEach((p) => p.exercises.forEach((e) => set.add(e.name)));
  logs.forEach((l) => l.type === "gym" && l.exercises.forEach((e) => set.add(e.name)));
  return [...set].sort((a, b) => a.localeCompare(b));
}
