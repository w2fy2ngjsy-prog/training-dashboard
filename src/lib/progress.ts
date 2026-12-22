import type { FlexLog, GymLog, GymSet, Log, RunLog, SurfLog, WeightLog } from "../types";
import { addDays, today as todayFn, weekStart } from "./date";
import { e1rm } from "./logs";

export type Range = "1M" | "3M" | "6M" | "All";
export const RANGES: Range[] = ["1M", "3M", "6M", "All"];

export function rangeStart(range: Range, logs: Log[], today = todayFn()): string {
  if (range === "1M") return addDays(today, -30);
  if (range === "3M") return addDays(today, -91);
  if (range === "6M") return addDays(today, -182);
  return logs.reduce((a, l) => (l.date < a ? l.date : a), today);
}

const asc = <T extends Log>(a: T, b: T) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt;

export function weeksBetween(start: string, end: string): string[] {
  const out: string[] = [];
  for (let w = weekStart(start); w <= end; w = addDays(w, 7)) out.push(w);
  return out;
}

export function monthsBetween(start: string, end: string): string[] {
  const out: string[] = [];
  let [y, m] = start.slice(0, 7).split("-").map(Number);
  const endKey = end.slice(0, 7);
  for (;;) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    out.push(key);
    if (key >= endKey) break;
    if (++m > 12) { m = 1; y++; }
  }
  return out;
}

// ── Running ──────────────────────────────────────────────────
export function runningSeries(logs: Log[], start: string, today = todayFn()) {
  const runs = logs.filter((l): l is RunLog => l.type === "run" && !!l.distanceKm && l.date >= start).sort(asc);
  if (!runs.length) return { weekly: [], longest: [], pace: [] };
  const weeks = weeksBetween(runs[0].date < start ? start : runs[0].date, today);
  const byWeek = (w: string) => runs.filter((r) => r.date >= w && r.date <= addDays(w, 6));
  return {
    weekly: weeks.map((w) => ({ x: w, y: +byWeek(w).reduce((a, r) => a + r.distanceKm!, 0).toFixed(1) })),
    longest: weeks
      .map((w) => ({ x: w, y: Math.max(0, ...byWeek(w).map((r) => r.distanceKm!)) }))
      .filter((p) => p.y > 0),
    // Weekly average pace (total time / total distance) of runs ≥ 5 km: smooths easy vs quality days.
    pace: weeks.flatMap((w) => {
      const list = byWeek(w).filter((r) => r.distanceKm! >= 5 && r.durationSec);
      const dist = list.reduce((a, r) => a + r.distanceKm!, 0);
      return dist ? [{ x: w, y: Math.round(list.reduce((a, r) => a + r.durationSec!, 0) / dist) }] : [];
    }),
  };
}

// ── Strength ─────────────────────────────────────────────────
export interface ExSession { date: string; best: GymSet; metric: number; volume: number; pr: boolean; logId: string }
export interface ExStat { name: string; sessions: ExSession[]; inRange: ExSession[]; pct: number | null; recentPR: boolean; bodyweight: boolean }

const bestSet = (sets: GymSet[]) =>
  [...sets].sort((a, b) => e1rm(b) - e1rm(a) || b.kg - a.kg || b.reps - a.reps)[0];

export function exerciseStats(logs: Log[], start: string, today = todayFn()): ExStat[] {
  const gyms = logs.filter((l): l is GymLog => l.type === "gym").sort(asc);
  const map = new Map<string, ExSession[]>();
  for (const g of gyms) {
    for (const e of g.exercises) {
      if (!e.sets.length) continue;
      const bw = e.sets.every((s) => s.kg === 0);
      const best = bw ? [...e.sets].sort((a, b) => b.reps - a.reps)[0] : bestSet(e.sets);
      const list = map.get(e.name) ?? [];
      list.push({ date: g.date, best, metric: bw ? best.reps : +e1rm(best).toFixed(1), volume: e.sets.reduce((a, s) => a + s.kg * s.reps, 0), pr: false, logId: g.id });
      map.set(e.name, list);
    }
  }
  const recent = addDays(today, -14);
  const out: ExStat[] = [];
  for (const [name, sessions] of map) {
    let max = -1;
    sessions.forEach((s, i) => { s.pr = i > 0 && s.metric > max; max = Math.max(max, s.metric); });
    const inRange = sessions.filter((s) => s.date >= start);
    if (!inRange.length) continue;
    const a = inRange[0], b = inRange.at(-1)!;
    out.push({
      name, sessions, inRange,
      pct: inRange.length > 1 && a.metric > 0 ? (b.metric - a.metric) / a.metric : null,
      recentPR: sessions.some((s) => s.pr && s.date >= recent),
      bodyweight: sessions.every((s) => s.best.kg === 0),
    });
  }
  return out.sort((x, y) => (y.pct ?? -Infinity) - (x.pct ?? -Infinity) || x.name.localeCompare(y.name));
}

export const weightSeries = (logs: Log[], start: string) =>
  logs.filter((l): l is WeightLog => l.type === "weight" && l.date >= start).sort(asc).map((w) => ({ x: w.date, y: w.kg }));

// ── Surf ─────────────────────────────────────────────────────
export function surfStats(logs: Log[], start: string, today = todayFn()) {
  const all = logs.filter((l): l is SurfLog => l.type === "surf").sort(asc);
  const inRange = all.filter((s) => s.date >= start);
  const months = inRange.length ? monthsBetween(inRange[0].date, today) : [];
  const perMonth = months.map((m) => {
    const list = inRange.filter((s) => s.date.startsWith(m));
    return { x: `${m}-01`, sessions: list.length, hours: +(list.reduce((a, s) => a + (s.minutes ?? 0), 0) / 60).toFixed(1) };
  });
  const year = today.slice(0, 4);
  const hours = (l: SurfLog[]) => l.reduce((a, s) => a + (s.minutes ?? 0), 0) / 60;
  const thisYear = all.filter((s) => s.date.startsWith(year));
  const breakdown = (key: "board" | "spot") => {
    const m = new Map<string, { sessions: number; hours: number }>();
    inRange.forEach((s) => {
      const k = s[key] || "Not set";
      const v = m.get(k) ?? { sessions: 0, hours: 0 };
      m.set(k, { sessions: v.sessions + 1, hours: v.hours + (s.minutes ?? 0) / 60 });
    });
    return [...m].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.sessions - a.sessions || b.hours - a.hours);
  };
  return {
    count: inRange.length,
    perMonth,
    totals: { yearSessions: thisYear.length, yearHours: hours(thisYear), allSessions: all.length, allHours: hours(all) },
    cumulative: all.map((s, i) => ({ x: s.date, y: i + 1 })),
    byBoard: breakdown("board"),
    bySpot: breakdown("spot"),
  };
}

// ── All activities ───────────────────────────────────────────
export function activityMonths(logs: Log[], start: string, today = todayFn()) {
  const list = logs.filter((l) => l.date >= start && l.type !== "weight" && l.type !== "flex");
  if (!list.length) return [];
  const first = list.reduce((a, l) => (l.date < a ? l.date : a), today);
  return monthsBetween(first, today).map((m) => {
    const values: Record<string, number> = { run: 0, gym: 0, surf: 0, mobility: 0 };
    list.forEach((l) => { if (l.date.startsWith(m)) values[l.type]++; });
    return { x: `${m}-01`, values };
  });
}

// ── Body ─────────────────────────────────────────────────────
/** Weigh-ins in range, weekly averages (for the smoothed line), kg to go and the 4-week trend. */
export function bodyStats(logs: Log[], start: string, target?: number, today = todayFn()) {
  const all = logs.filter((l): l is WeightLog => l.type === "weight").sort(asc).map((w) => ({ x: w.date, y: w.kg }));
  const points = all.filter((p) => p.x >= start);
  const first = points[0]?.x, last = points.at(-1)?.x;

  const weeks = new Map<string, number[]>();
  points.forEach((p) => { const w = weekStart(p.x); weeks.set(w, [...(weeks.get(w) ?? []), p.y]); });
  const weekly = [...weeks].map(([w, ys]) => {
    let x = addDays(w, 3);
    if (first && x < first) x = first;
    if (last && x > last) x = last;
    return { x, y: +(ys.reduce((a, b) => a + b, 0) / ys.length).toFixed(2) };
  });

  // Least-squares slope over the last 28 days → kg per week.
  const recent = all.filter((p) => p.x >= addDays(today, -28));
  let perWeek: number | null = null;
  if (recent.length >= 2) {
    const ts = recent.map((p) => new Date(p.x + "T12:00").getTime() / 864e5);
    const span = ts.at(-1)! - ts[0];
    if (span >= 3) {
      const mt = ts.reduce((a, b) => a + b, 0) / ts.length;
      const my = recent.reduce((a, p) => a + p.y, 0) / recent.length;
      const num = ts.reduce((a, t, i) => a + (t - mt) * (recent[i].y - my), 0);
      const den = ts.reduce((a, t) => a + (t - mt) ** 2, 0);
      perWeek = den ? (num / den) * 7 : null;
    }
  }

  const latest = all.at(-1)?.y;
  return { points, weekly, latest, toGo: latest != null && target != null ? latest - target : null, perWeek };
}

// ── Flexibility ──────────────────────────────────────────────
export function flexSeries(logs: Log[], start: string) {
  const checks = logs.filter((l): l is FlexLog => l.type === "flex" && l.date >= start).sort(asc);
  const pick = (k: "toeTouchCm" | "splitLeftCm" | "splitRightCm") =>
    checks.filter((c) => c[k] != null).map((c) => ({ x: c.date, y: c[k]! }));
  return { toe: pick("toeTouchCm"), left: pick("splitLeftCm"), right: pick("splitRightCm") };
}
