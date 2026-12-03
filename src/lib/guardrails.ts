import type { Log, RunLog, Settings } from "../types";
import { addDays, daysBetween, weekStart } from "./date";
import { fmtKm, fmtPace } from "./format";
import { isPaused, planStart, runKmBetween, runRampBack, weekSummary } from "./plan";

export interface Banner { id: string; tone: "caution" | "warn" | "info"; title: string; body: string }

const EASY_LIMIT = 375; // 6:15 /km

/** Gentle training-load nudges. Never blocking; each can be dismissed for the day. */
export function guardrails(settings: Settings, logs: Log[], today: string): Banner[] {
  const out: Banner[] = [];
  // All current guardrails are about running; none apply while running is paused.
  if (isPaused(settings, "run", today)) return out;
  const wk = weekStart(today);
  const runs = logs
    .filter((l): l is RunLog => l.type === "run")
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt);

  // 1. Pain: any ≥ 4 in the last week, or worse than the previous run.
  const latest = runs.at(-1);
  if (latest && daysBetween(latest.date, today) <= 7) {
    const prev = runs.at(-2);
    const peak = Math.max(latest.shinPain ?? 0, latest.anklePain ?? 0);
    const worse = prev && ((latest.shinPain ?? 0) > (prev.shinPain ?? 0) || (latest.anklePain ?? 0) > (prev.anklePain ?? 0));
    // "Worse" needs at least 2/10 so a 0 → 1 niggle doesn't trigger it.
    if (peak >= 4 || (worse && peak >= 2)) {
      const where = (latest.shinPain ?? 0) >= (latest.anklePain ?? 0) ? "Shin" : "Ankle";
      out.push({
        id: `pain-${latest.id}`, tone: "warn", title: "Back off",
        body: `${where} pain ${peak >= 4 ? `at ${peak}/10` : "is up since your last run"}. Cut volume and swap the next quality run for an easy one.`,
      });
    }
  }

  // 2. Weekly distance jump > ~10%.
  const thisKm = runKmBetween(logs, wk, today);
  const lastKm = runKmBetween(logs, addDays(wk, -7), addDays(wk, -1));
  // No real previous week to compare against during the first 2 weeks of a plan,
  // or of coming back from a running pause of a week or more.
  const settled = today >= addDays(planStart(settings), 14) && !runRampBack(settings, today);
  if (settled && lastKm > 0 && thisKm > lastKm * 1.1) {
    out.push({
      id: `km-${wk}`, tone: "caution", title: `Distance up ${Math.round((thisKm / lastKm - 1) * 100)}% on last week`,
      body: `${fmtKm(thisKm)} km so far vs ${fmtKm(lastKm)} km. Build by about 10% a week to protect your shins.`,
    });
  }

  // 3. Two easy runs in a row too fast.
  const easy = runs.filter((r) => r.runType === "easy" && r.distanceKm && r.durationSec);
  const [a, b] = easy.slice(-2);
  if (a && b && daysBetween(b.date, today) <= 10) {
    const pa = a.durationSec! / a.distanceKm!, pb = b.durationSec! / b.distanceKm!;
    if (pa < EASY_LIMIT && pb < EASY_LIMIT) {
      out.push({
        id: `easy-${b.id}`, tone: "caution", title: "Keep easy days easy",
        body: `Your last two easy runs were ${fmtPace(pa)} and ${fmtPace(pb)} /km. Aim for 6:15 /km or slower.`,
      });
    }
  }

  // 4. Missed runs: never double up, hold the long run instead.
  const thisWeek = weekSummary(settings, logs, today, today);
  const lastWeek = weekSummary(settings, logs, addDays(wk, -7), today);
  if (thisWeek.missedRuns >= 2) {
    out.push({
      id: `missed-${wk}`, tone: "info", title: `${thisWeek.missedRuns} runs missed this week`,
      body: "No need to make them up. Next week, repeat this week’s long-run distance rather than increasing it.",
    });
  } else if (lastWeek.missedRuns >= 2) {
    out.push({
      id: `missed-prev-${wk}`, tone: "info", title: "Hold your long run this week",
      body: `Last week had ${lastWeek.missedRuns} missed runs. Repeat ${lastWeek.longest ? `${fmtKm(lastWeek.longest)} km` : "last week’s distance"} for the long run rather than increasing it.`,
    });
  }

  return out;
}
