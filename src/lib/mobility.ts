import { DAILY, DEFAULT_SPLITS_DAYS, PREHAB, SPLITS, type RoutineItem } from "../data/routines";
import type { FlexLog, Log, MobilityLog, Settings } from "../types";
import { addDays, daysBetween, weekday } from "./date";
import { weekPlan } from "./plan";
import { deleteLog, newId, saveLog } from "./logs";
import { getDB } from "./store";

export type Routine = "daily" | "prehab" | "splits";
export const ROUTINE_ITEMS: Record<Routine, RoutineItem[]> = { daily: DAILY, prehab: PREHAB, splits: SPLITS };
export const ROUTINE_NAME: Record<Routine, string> = { daily: "Daily mobility", prehab: "Prehab", splits: "Toe touch & splits" };

export const splitsDays = (s: Settings) => s.splitsDays ?? DEFAULT_SPLITS_DAYS;

/** A long run planned or logged that day: splits are skipped after long runs. */
export const longRunOn = (s: Settings, logs: Log[], day: string) =>
  logs.some((l) => l.type === "run" && l.date === day && l.runType === "long") ||
  weekPlan(s, day).some((i) => i.day === day && !i.skipped && !i.paused && i.session.runType === "long");

export const splitsToday = (s: Settings, logs: Log[], day: string) =>
  splitsDays(s).includes(weekday(day)) && !longRunOn(s, logs, day);

export const FLEX_EVERY = 14;

/** Latest flexibility check and days until the next one (≤ 0 = due). */
export function flexCheck(logs: Log[], today: string) {
  const last = logs.filter((l): l is FlexLog => l.type === "flex").sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt).at(-1);
  return { last, dueIn: last ? FLEX_EVERY - daysBetween(last.date, today) : 0 };
}

export const findLog = (logs: Log[], routine: MobilityLog["routine"], day: string) =>
  logs.find((l): l is MobilityLog => l.type === "mobility" && l.routine === routine && l.date === day);

/** Store today's ticks as one log per routine per day. No ticks → no log. */
export function setTicks(routine: Routine, ids: string[], day: string) {
  const items = ROUTINE_ITEMS[routine];
  const ordered = items.map((i) => i.id).filter((id) => ids.includes(id));
  const existing = findLog(getDB().logs, routine, day);
  if (!ordered.length) { if (existing) deleteLog(existing.id); return; }
  const now = Date.now();
  saveLog({
    ...(existing ?? { id: newId(), createdAt: now, updatedAt: now }),
    type: "mobility", routine, date: day, itemsDone: ordered, complete: ordered.length === items.length,
  });
}

/** A day counts when the daily routine or post-run stretches were completed. */
const streakDays = (logs: Log[]) =>
  new Set(logs.filter((l) => l.type === "mobility" && l.complete && (l.routine === "daily" || l.routine === "postrun")).map((l) => l.date));

export function streak(logs: Log[], today: string) {
  const days = streakDays(logs);
  // Today not done yet doesn't break the streak.
  let d = days.has(today) ? today : addDays(today, -1);
  let current = 0;
  while (days.has(d)) { current++; d = addDays(d, -1); }
  let best = 0, run = 0, prev = "";
  for (const day of [...days].sort()) {
    run = prev && addDays(prev, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    prev = day;
  }
  return { current, best, doneToday: days.has(today), days };
}
