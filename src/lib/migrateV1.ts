// One-way COPY of v1 data into the v2 model. Never writes or deletes v1 keys.
import { GYM_PLANS } from "../data/gymPlans";
import type { GymLog, Log, RunLog, Settings, Split, SurfLog, WeightLog } from "../types";
import { isValidDay } from "./date";

export const V1_KEYS = [
  "tracker_sessions", "lift_logs", "weight_entries", "weight_goals",
  "theme", "classes", "sleep_times", "ticked_sessions", "mobility_ticked",
] as const;

type Raw = Record<string, string | null | undefined>;

interface V1Session { id?: number | string; date?: string; type?: string; subtype?: string; notes?: string; surfHours?: string | number }
interface V1Lift { id?: number | string; date?: string; weight?: number | string; sets?: number | string; reps?: number | string }
interface V1Weight { id?: number | string; date?: string; weight?: number | string }

const parse = <T,>(raw: string | null | undefined, fallback: T): T => {
  if (!raw) return fallback;
  try { return (JSON.parse(raw) as T) ?? fallback; } catch { return fallback; }
};
const num = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return Number.isFinite(n) ? n : null;
};
const stamp = (id: unknown): number => {
  const n = num(id);
  return n && n > 1e12 ? n : Date.now();
};

/** Exercise name → plan it belongs to (first match). */
const planOf = (exercise: string): string | undefined =>
  Object.keys(GYM_PLANS).find((p) => GYM_PLANS[p].exercises.some((e) => e.name === exercise));

const planInfo = (plan: string | undefined): { split: Split; variant: "A" | "B"; plan?: string } => {
  const p = plan && GYM_PLANS[plan];
  if (p) return { split: p.split, variant: p.variant, plan };
  const lower = (plan ?? "").toLowerCase();
  const split: Split = lower.includes("pull") ? "pull" : lower.includes("leg") ? "legs" : "push";
  return { split, variant: lower.endsWith(" b") ? "B" : "A", plan: plan || undefined };
};

export function readV1FromStorage(): Raw {
  const out: Raw = {};
  for (const k of V1_KEYS) {
    try { out[k] = localStorage.getItem(k); } catch { /* ignore */ }
  }
  return out;
}

export const hasV1Data = (raw: Raw) =>
  ["tracker_sessions", "lift_logs", "weight_entries"].some((k) => {
    const v = parse<unknown>(raw[k], null);
    return Array.isArray(v) ? v.length > 0 : !!v && typeof v === "object" && Object.keys(v).length > 0;
  });

export function migrateV1(raw: Raw): {
  logs: Log[];
  weightGoal?: Settings["weightGoal"];
  counts: Record<string, number>;
} {
  const sessions = parse<V1Session[]>(raw.tracker_sessions, []);
  const lifts = parse<Record<string, V1Lift[]>>(raw.lift_logs, {});
  const weights = parse<V1Weight[]>(raw.weight_entries, []);
  const wg = parse<{ start?: unknown; target?: unknown } | null>(raw.weight_goals, null);

  const logs: Log[] = [];
  const gymByDate = new Map<string, GymLog[]>();

  for (const s of Array.isArray(sessions) ? sessions : []) {
    if (!isValidDay(s.date)) continue;
    const t = stamp(s.id);
    const base = { date: s.date, createdAt: t, updatedAt: t, source: "v1" as const };
    const notes = s.notes?.trim() || undefined;
    if (s.type === "gym") {
      const g: GymLog = { ...base, id: `v1-gym-${s.id ?? t}`, type: "gym", ...planInfo(s.subtype), exercises: [], notes };
      logs.push(g);
      gymByDate.set(s.date, [...(gymByDate.get(s.date) ?? []), g]);
    } else if (s.type === "run") {
      const r: RunLog = { ...base, id: `v1-run-${s.id ?? t}`, type: "run", distanceKm: null, durationSec: null, notes };
      logs.push(r);
    } else if (s.type === "surf") {
      const h = num(s.surfHours);
      const sf: SurfLog = { ...base, id: `v1-surf-${s.id ?? t}`, type: "surf", minutes: h ? Math.round(h * 60) : null, countsAsCardio: false, notes };
      logs.push(sf);
    }
  }

  // lift_logs → attach to the gym session that day, or create one.
  let liftEntries = 0;
  const liftsByDate = new Map<string, { name: string; e: V1Lift }[]>();
  for (const [name, entries] of Object.entries(lifts && typeof lifts === "object" ? lifts : {})) {
    for (const e of Array.isArray(entries) ? entries : []) {
      if (!isValidDay(e.date)) continue;
      liftEntries++;
      liftsByDate.set(e.date, [...(liftsByDate.get(e.date) ?? []), { name, e }]);
    }
  }
  for (const [date, items] of liftsByDate) {
    let g = gymByDate.get(date)?.[0];
    if (!g) {
      const votes = new Map<string, number>();
      items.forEach(({ name }) => { const p = planOf(name); if (p) votes.set(p, (votes.get(p) ?? 0) + 1); });
      const plan = [...votes].sort((a, b) => b[1] - a[1])[0]?.[0];
      const t = Math.min(...items.map(({ e }) => stamp(e.id)));
      g = { id: `v1-lifts-${date}`, type: "gym", date, createdAt: t, updatedAt: t, source: "v1", ...planInfo(plan), exercises: [] };
      logs.push(g);
    }
    for (const { name, e } of items) {
      const kg = num(e.weight) ?? 0;
      const reps = Math.round(num(e.reps) ?? 0);
      const n = Math.max(1, Math.min(20, Math.round(num(e.sets) ?? 1)));
      const sets = Array.from({ length: n }, () => ({ kg, reps }));
      const ex = g.exercises.find((x) => x.name === name);
      if (ex) ex.sets.push(...sets); else g.exercises.push({ name, sets });
    }
  }

  for (const w of Array.isArray(weights) ? weights : []) {
    const kg = num(w.weight);
    if (!isValidDay(w.date) || kg == null) continue;
    const t = stamp(w.id);
    const wl: WeightLog = { id: `v1-weight-${w.id ?? t}`, type: "weight", date: w.date, createdAt: t, updatedAt: t, source: "v1", kg };
    logs.push(wl);
  }

  const start = num(wg?.start), target = num(wg?.target);
  return {
    logs,
    weightGoal: start != null && target != null ? { start, target } : undefined,
    counts: {
      sessions: Array.isArray(sessions) ? sessions.length : 0,
      liftEntries,
      weights: Array.isArray(weights) ? weights.length : 0,
    },
  };
}
