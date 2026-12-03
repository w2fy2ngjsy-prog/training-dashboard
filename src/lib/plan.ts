import { PREHAB_DAYS } from "../data/defaults";
import type { GymLog, Log, Pause, PlannedSession, PlanOverride, PlanVersion, RunLog, Settings, SurfLog, WeekTemplate } from "../types";
import { addDays, daysBetween, today as todayFn, weekday, weekStart } from "./date";
import { newId } from "./logs";

export type SlotStatus = "done" | "missed" | "skipped" | "paused" | "today" | "planned";

/** One planned session placed on a day of a specific week. */
export interface PlanItem {
  /** Stable id within the week: origin day + session key + occurrence. */
  id: string;
  day: string;
  session: PlannedSession;
  /** Day it was planned on before a one-off move. */
  origin: string;
  key: string;
  movedFrom?: string;
  skipped?: boolean;
  paused?: boolean;
}

export interface Slot extends PlanItem { status: SlotStatus; logId?: string }

/** Sessions that count toward planned-vs-done (mobility tracked separately). */
const counts = (s: PlannedSession) => s.kind === "run" || s.kind === "gym" || s.kind === "surf";

/** First day plan tracking applies. Missing = no limit. */
export const planStart = (settings: Settings) => settings.planStartDate ?? "0000-01-01";

// ── Plan versions ────────────────────────────────────────────
const sorted = (v: PlanVersion[]) => [...v].sort((a, b) => a.from.localeCompare(b.from));

/** The plan version in force on a day (the earliest one for days before any version). */
export function versionFor(settings: Settings, day: string): PlanVersion {
  const list = sorted(settings.planVersions);
  return list.filter((v) => v.from <= day).at(-1) ?? list[0];
}

export const latestVersion = (settings: Settings) => sorted(settings.planVersions).at(-1)!;

export const templateFor = (settings: Settings, day: string): PlannedSession[] =>
  (versionFor(settings, day).week[weekday(day)] ?? []).filter((s) => s.kind !== "prehab");

/** Save a new weekly plan from `from`. Later versions are replaced; earlier ones stay as history. */
export function withPlan(settings: Settings, week: WeekTemplate, from: string): Settings {
  const kept = settings.planVersions.filter((v) => v.from < from);
  const prev = sorted(kept).at(-1);
  const same = prev && JSON.stringify(prev.week) === JSON.stringify(week);
  return { ...settings, planVersions: same ? kept : [...kept, { id: newId(), from, week }] };
}

export const isPrehabDay = (day: string) => PREHAB_DAYS.includes(weekday(day));

// ── Pauses ───────────────────────────────────────────────────
const covers = (p: Pause, day: string) => day >= p.start && (!p.end || day <= p.end);
const pausesKind = (p: Pause, kind: "run" | "gym") => p.what === "both" || p.what === kind;

export const pauseFor = (settings: Settings, kind: "run" | "gym", day: string) =>
  settings.pauses.find((p) => pausesKind(p, kind) && covers(p, day));

export const isPaused = (settings: Settings, kind: PlannedSession["kind"] | Log["type"], day: string) =>
  (kind === "run" || kind === "gym") && !!pauseFor(settings, kind, day);

/** Pauses active on a day. */
export const activePauses = (settings: Settings, day: string) => settings.pauses.filter((p) => covers(p, day));

/** End pauses as of `day`: ones not started yet are removed, others end yesterday. */
export function resumed(settings: Settings, ids: string[], day: string): Settings {
  const pauses = settings.pauses
    .filter((p) => !(ids.includes(p.id) && p.start >= day))
    .map((p) => (ids.includes(p.id) ? { ...p, end: addDays(day, -1) } : p));
  return { ...settings, pauses };
}

/** True during the first 2 weeks back from a running pause of 7+ days. */
export function runRampBack(settings: Settings, day: string): boolean {
  return settings.pauses.some((p) => {
    if (!pausesKind(p, "run") || !p.end || p.end >= day) return false;
    if (daysBetween(p.start, p.end) + 1 < 7) return false;
    return day < addDays(p.end, 15);
  });
}

// ── One-off overrides ────────────────────────────────────────
export const sessionKey = (s: PlannedSession) =>
  [s.kind, s.split ?? "", s.variant ?? "", s.runType ?? "", s.garmin ? "g" : ""].join(":");

export function withOverride(settings: Settings, item: PlanItem, change: { action: "skip" } | { action: "move"; to: string } | null): Settings {
  const rest = settings.overrides.filter((o) => !(o.origin === item.origin && o.key === item.key));
  if (!change || (change.action === "move" && change.to === item.origin)) return { ...settings, overrides: rest };
  const o: PlanOverride = { id: newId(), origin: item.origin, key: item.key, ...change };
  return { ...settings, overrides: [...rest, o] };
}

/** Every planned session in the week of `anyDay`, with one-off moves, skips and pauses applied. */
export function weekPlan(settings: Settings, anyDay: string): PlanItem[] {
  const start = weekStart(anyDay);
  const items: PlanItem[] = [];
  for (let i = 0; i < 7; i++) {
    const origin = addDays(start, i);
    const seen: Record<string, number> = {};
    for (const session of templateFor(settings, origin)) {
      const base = sessionKey(session);
      const key = `${base}#${(seen[base] = (seen[base] ?? 0) + 1)}`;
      const o = settings.overrides.find((x) => x.origin === origin && x.key === key);
      const day = o?.action === "move" && o.to && weekStart(o.to) === start ? o.to : origin;
      items.push({
        id: `${origin}|${key}`, day, session, origin, key,
        movedFrom: day !== origin ? origin : undefined,
        skipped: o?.action === "skip" || undefined,
        paused: isPaused(settings, session.kind, day) || undefined,
      });
    }
  }
  return items.sort((a, b) => a.day.localeCompare(b.day));
}

// ── Planned vs done ──────────────────────────────────────────
/**
 * Match a week's logs to its planned slots. Same-day matches first, then the
 * nearest leftover log of the same kind anywhere in the week (sessions often
 * shift a day). Cardio surfs can fill unmatched easy runs. Nothing is ever
 * rescheduled or doubled: unmatched past slots are simply "missed". Skipped and
 * paused sessions are kept for display but never planned or missed, and logs
 * on paused days are bonus sessions.
 */
export function weekSlots(settings: Settings, logs: Log[], anyDayInWeek: string, today = todayFn()) {
  const start = weekStart(anyDayInWeek);
  const end = addDays(start, 6);
  // Before the plan start nothing is planned, missed, or matched.
  const from = planStart(settings) > start ? planStart(settings) : start;
  const inWeek = logs.filter((l) => l.date >= from && l.date <= end && !isPaused(settings, l.type, l.date));
  const pool = {
    run: inWeek.filter((l): l is RunLog => l.type === "run"),
    gym: inWeek.filter((l): l is GymLog => l.type === "gym"),
    surf: inWeek.filter((l): l is SurfLog => l.type === "surf"),
  };
  const used = new Set<string>();
  const slots: Slot[] = weekPlan(settings, start)
    .filter((it) => it.day >= from && counts(it.session))
    .map((it) => ({ ...it, status: "planned" }));
  const active = slots.filter((s) => !s.skipped && !s.paused);

  const pick = (slot: Slot, sameDay: boolean) => {
    const kind = slot.session.kind as "run" | "gym" | "surf";
    const cands = (pool[kind] as Log[]).filter((l) => !used.has(l.id) && (!sameDay || l.date === slot.day));
    if (!cands.length) return;
    const score = (l: Log) =>
      Math.abs(daysBetween(slot.day, l.date)) * 10 +
      (l.type === "gym" && slot.session.split && l.split !== slot.session.split ? 5 : 0) +
      (l.type === "gym" && slot.session.split && (l.variant ?? "A") !== (slot.session.variant ?? "A") ? 2 : 0) +
      (l.type === "run" && slot.session.runType && l.runType !== slot.session.runType ? 3 : 0);
    const best = cands.sort((a, b) => score(a) - score(b))[0];
    used.add(best.id);
    slot.logId = best.id;
  };
  active.forEach((s) => pick(s, true));
  active.filter((s) => !s.logId).forEach((s) => pick(s, false));

  // Cardio surfs stand in for unmatched easy (or unlabelled) runs.
  for (const s of active) {
    if (s.logId || s.session.kind !== "run" || (s.session.runType && s.session.runType !== "easy")) continue;
    const surf = pool.surf.find((l) => l.countsAsCardio && !used.has(l.id));
    if (surf) { used.add(surf.id); s.logId = surf.id; }
  }

  for (const s of slots) {
    s.status = s.paused ? "paused" : s.skipped ? "skipped" : s.logId ? "done"
      : s.day < today ? (s.session.optional ? "skipped" : "missed") : s.day === today ? "today" : "planned";
  }
  // Run/gym/surf logs in the week that no plan slot claimed.
  const bonus = logs.filter((l) => (l.type === "run" || l.type === "gym" || l.type === "surf") && l.date >= start && l.date <= end && !used.has(l.id));
  return { slots, bonus };
}

export function weekSummary(settings: Settings, logs: Log[], day: string, today = todayFn()) {
  const { slots, bonus } = weekSlots(settings, logs, day, today);
  const start = weekStart(day), end = addDays(start, 6);
  const runs = logs.filter((l): l is RunLog => l.type === "run" && l.date >= start && l.date <= end);
  const live = slots.filter((s) => s.status !== "paused" && s.status !== "skipped");
  return {
    slots,
    bonus,
    planned: live.filter((s) => !s.session.optional).length,
    done: live.filter((s) => s.status === "done").length,
    missed: live.filter((s) => s.status === "missed").length,
    missedRuns: live.filter((s) => s.status === "missed" && s.session.kind === "run").length,
    km: runs.reduce((a, r) => a + (r.distanceKm ?? 0), 0),
    longest: runs.reduce((a, r) => Math.max(a, r.distanceKm ?? 0), 0),
  };
}

export const runKmBetween = (logs: Log[], start: string, end: string) =>
  logs.reduce((a, l) => a + (l.type === "run" && l.date >= start && l.date <= end ? l.distanceKm ?? 0 : 0), 0);
