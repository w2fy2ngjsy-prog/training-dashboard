import type { GymLog, Log, PlannedSession, RunLog, Settings, SurfLog } from "../types";
import { addDays, daysBetween, today as todayFn, weekStart } from "./date";

export type SlotStatus = "done" | "missed" | "skipped" | "today" | "planned";
export interface Slot { day: string; session: PlannedSession; status: SlotStatus; logId?: string }

/** Sessions that count toward planned-vs-done (mobility/prehab tracked separately). */
const counts = (s: PlannedSession) => s.kind === "run" || s.kind === "gym" || s.kind === "surf";

/** First day plan tracking applies. Missing = no limit. */
export const planStart = (settings: Settings) => settings.planStartDate ?? "0000-01-01";

export const isAway = (settings: Settings, day: string) =>
  settings.awayPeriods.some((p) => day >= p.start && day <= p.end);

/** Planned sessions for a day, with gym removed on away days. */
export function plannedFor(settings: Settings, day: string): PlannedSession[] {
  const idx = (new Date(day + "T12:00").getDay() + 6) % 7;
  const list = settings.weekTemplate[idx] ?? [];
  return isAway(settings, day) ? list.filter((s) => s.kind !== "gym") : list;
}

/**
 * Match a week's logs to its planned slots. Same-day matches first, then the
 * nearest leftover log of the same kind anywhere in the week (sessions often
 * shift a day). Cardio surfs can fill unmatched easy-run slots. Nothing is ever
 * rescheduled or doubled: unmatched past slots are simply "missed".
 */
export function weekSlots(settings: Settings, logs: Log[], anyDayInWeek: string, today = todayFn()): Slot[] {
  const start = weekStart(anyDayInWeek);
  const end = addDays(start, 6);
  // Before the plan start nothing is planned, missed, or matched.
  const from = planStart(settings) > start ? planStart(settings) : start;
  const inWeek = logs.filter((l) => l.date >= from && l.date <= end);
  const pool = {
    run: inWeek.filter((l): l is RunLog => l.type === "run"),
    gym: inWeek.filter((l): l is GymLog => l.type === "gym"),
    surf: inWeek.filter((l): l is SurfLog => l.type === "surf"),
  };
  const used = new Set<string>();
  const slots: Slot[] = [];
  for (let i = 0; i < 7; i++) {
    const day = addDays(start, i);
    if (day < from) continue;
    for (const session of plannedFor(settings, day)) if (counts(session)) slots.push({ day, session, status: "planned" });
  }

  const pick = (slot: Slot, sameDay: boolean) => {
    const kind = slot.session.kind as "run" | "gym" | "surf";
    const cands = (pool[kind] as Log[]).filter((l) => !used.has(l.id) && (!sameDay || l.date === slot.day));
    if (!cands.length) return;
    const score = (l: Log) =>
      Math.abs(daysBetween(slot.day, l.date)) * 10 +
      (l.type === "gym" && slot.session.split && l.split !== slot.session.split ? 5 : 0) +
      (l.type === "run" && slot.session.runType && l.runType !== slot.session.runType ? 3 : 0);
    const best = cands.sort((a, b) => score(a) - score(b))[0];
    used.add(best.id);
    slot.logId = best.id;
  };
  slots.forEach((s) => pick(s, true));
  slots.filter((s) => !s.logId).forEach((s) => pick(s, false));

  // Cardio surfs stand in for unmatched easy runs.
  for (const s of slots) {
    if (s.logId || s.session.kind !== "run" || (s.session.runType ?? "easy") !== "easy") continue;
    const surf = pool.surf.find((l) => l.countsAsCardio && !used.has(l.id));
    if (surf) { used.add(surf.id); s.logId = surf.id; }
  }

  for (const s of slots) {
    s.status = s.logId ? "done" : s.day < today ? (s.session.optional ? "skipped" : "missed") : s.day === today ? "today" : "planned";
  }
  return slots;
}

export function weekSummary(settings: Settings, logs: Log[], day: string, today = todayFn()) {
  const slots = weekSlots(settings, logs, day, today);
  const start = weekStart(day), end = addDays(start, 6);
  const runs = logs.filter((l): l is RunLog => l.type === "run" && l.date >= start && l.date <= end);
  return {
    slots,
    planned: slots.filter((s) => !s.session.optional).length,
    done: slots.filter((s) => s.status === "done").length,
    missedRuns: slots.filter((s) => s.status === "missed" && s.session.kind === "run").length,
    km: runs.reduce((a, r) => a + (r.distanceKm ?? 0), 0),
    longest: runs.reduce((a, r) => Math.max(a, r.distanceKm ?? 0), 0),
  };
}

export const runKmBetween = (logs: Log[], start: string, end: string) =>
  logs.reduce((a, l) => a + (l.type === "run" && l.date >= start && l.date <= end ? l.distanceKm ?? 0 : 0), 0);
