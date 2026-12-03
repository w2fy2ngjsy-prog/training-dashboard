import type { DB, PlannedSession, Settings, WeekTemplate } from "../types";
import { today } from "../lib/date";

export const SCHEMA_VERSION = 3;

/** Start date given to data created before plan start dates existed (the v2 rebuild). */
export const REBUILD_PLAN_START = "2026-12-02";

/** Monday of the week the Garmin Coach plan replaced the original template. */
export const GARMIN_PLAN_FROM = "2026-11-30";

/** Prehab is automatic on these weekdays (0 = Monday), like daily mobility. */
export const PREHAB_DAYS = [1, 3];

export const S = {
  run: { kind: "run", label: "Run" },
  easy: { kind: "run", runType: "easy", label: "Easy run" },
  quality: { kind: "run", runType: "quality", label: "Quality run" },
  long: { kind: "run", runType: "long", label: "Long run" },
  garmin: { kind: "run", garmin: true, label: "Run · Garmin decides" },
  push: { kind: "gym", split: "push", label: "Push" },
  pushB: { kind: "gym", split: "push", variant: "B", label: "Push B" },
  pull: { kind: "gym", split: "pull", label: "Pull" },
  pullB: { kind: "gym", split: "pull", variant: "B", label: "Pull B" },
  legs: { kind: "gym", split: "legs", label: "Legs" },
  surf: { kind: "surf", label: "Surf" },
  rest: { kind: "rest", label: "Rest" },
} satisfies Record<string, PlannedSession>;

/** Matches the Garmin Coach plan: runs Tue, Thu (long), Sat, Sun. */
export const DEFAULT_WEEK: WeekTemplate = {
  0: [S.legs],
  1: [S.run],
  2: [S.push],
  3: [S.long],
  4: [S.pull],
  5: [S.run],
  6: [S.run],
};

export const HM_GOAL = { date: "2027-03-25", targetTimeSec: 6900 };

export const defaultSettings = (): Settings => ({
  goals: [
    { id: "goal-hm", name: "Half marathon 1:55", date: HM_GOAL.date, kind: "time", distanceKm: 21.1, targetTimeSec: HM_GOAL.targetTimeSec },
    { id: "goal-wfl", name: "Wings for Life World Run", date: "2027-05-09", kind: "distance" },
    { id: "goal-marathon", name: "Marathon", date: "2027-11-01", kind: "time", distanceKm: 42.195, approxDate: true },
  ],
  activeGoalId: "goal-hm",
  planVersions: [{ id: "plan-default", from: "0000-01-01", week: DEFAULT_WEEK }],
  overrides: [],
  boards: [],
  spots: [],
  pauses: [],
});

export const emptyDB = (): DB => ({
  schemaVersion: SCHEMA_VERSION,
  logs: [],
  settings: { ...defaultSettings(), planStartDate: today() },
  meta: {},
});
