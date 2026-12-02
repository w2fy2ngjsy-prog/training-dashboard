import type { DB, Settings, WeekTemplate } from "../types";
import { today } from "../lib/date";

export const SCHEMA_VERSION = 2;

/** Start date given to data created before plan start dates existed (the v2 rebuild). */
export const REBUILD_PLAN_START = "2026-12-02";

export const DEFAULT_WEEK: WeekTemplate = {
  0: [{ kind: "gym", split: "push", label: "Push" }],
  1: [{ kind: "run", runType: "easy", label: "Easy run" }, { kind: "prehab", label: "Prehab" }],
  2: [{ kind: "gym", split: "legs", label: "Legs" }],
  3: [{ kind: "run", runType: "quality", label: "Quality run" }, { kind: "prehab", label: "Prehab" }],
  4: [{ kind: "gym", split: "pull", label: "Pull" }],
  5: [{ kind: "run", runType: "long", label: "Long run" }],
  6: [{ kind: "run", runType: "easy", label: "Easy run", optional: true }],
};

export const defaultSettings = (): Settings => ({
  goals: [
    { id: "goal-hm", name: "Half marathon sub-2:00", date: "2027-04-10", kind: "time", distanceKm: 21.1, targetTimeSec: 7200 },
    { id: "goal-wfl", name: "Wings for Life World Run", date: "2027-05-09", kind: "distance" },
    { id: "goal-marathon", name: "Marathon", date: "2027-11-01", kind: "time", distanceKm: 42.195, approxDate: true },
  ],
  activeGoalId: "goal-hm",
  weekTemplate: DEFAULT_WEEK,
  boards: [],
  spots: [],
  awayPeriods: [],
});

export const emptyDB = (): DB => ({
  schemaVersion: SCHEMA_VERSION,
  logs: [],
  settings: { ...defaultSettings(), planStartDate: today() },
  meta: {},
});
