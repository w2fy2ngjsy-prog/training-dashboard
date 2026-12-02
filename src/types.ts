export type ID = string;
export type Split = "push" | "pull" | "legs";
export type RunType = "easy" | "long" | "quality" | "race" | "tt";

interface Base {
  id: ID;
  /** Local calendar day, YYYY-MM-DD. */
  date: string;
  createdAt: number;
  updatedAt: number;
  source?: "v1";
}

export interface RunLog extends Base {
  type: "run";
  distanceKm: number | null;
  durationSec: number | null;
  runType?: RunType;
  rpe?: number;
  shinPain?: number;
  anklePain?: number;
  notes?: string;
}

export interface GymSet { kg: number; reps: number }

export interface GymLog extends Base {
  type: "gym";
  split: Split;
  variant?: "A" | "B";
  /** Name of the plan used, e.g. "Push Day B". */
  plan?: string;
  exercises: { name: string; sets: GymSet[] }[];
  durationSec?: number;
  notes?: string;
}

export interface SurfLog extends Base {
  type: "surf";
  spot?: string;
  board?: string;
  minutes: number | null;
  waveSize?: string;
  wind?: string;
  conditions?: string;
  notes?: string;
  rating?: number;
  countsAsCardio: boolean;
}

export interface WeightLog extends Base { type: "weight"; kg: number }

export interface MobilityLog extends Base {
  type: "mobility";
  routine: "daily" | "prehab" | "postrun";
  itemsDone: string[];
  complete: boolean;
}

export type Log = RunLog | GymLog | SurfLog | WeightLog | MobilityLog;
export type LogType = Log["type"];

export interface Goal {
  id: ID;
  name: string;
  date: string;
  kind: "time" | "distance";
  distanceKm?: number;
  targetTimeSec?: number;
  targetDistanceKm?: number;
  /** Date is a rough estimate. */
  approxDate?: boolean;
}

export interface PlannedSession {
  kind: "gym" | "run" | "surf" | "rest" | "prehab";
  split?: Split;
  runType?: RunType;
  label: string;
  optional?: boolean;
}

/** 0 = Monday … 6 = Sunday */
export type WeekTemplate = Record<number, PlannedSession[]>;

export interface GymPlan {
  split: Split;
  variant: "A" | "B";
  muscles: string;
  exercises: { name: string; sets: string; weight?: string; note?: string }[];
}

export interface Settings {
  goals: Goal[];
  activeGoalId: ID | null;
  weekTemplate: WeekTemplate;
  boards: string[];
  spots: string[];
  lastBoard?: string;
  lastSpot?: string;
  awayPeriods: { id: ID; start: string; end: string; label?: string }[];
  workerUrl?: string;
  weightGoal?: { start: number; target: number };
  /** Plan tracking (planned vs done, missed, guardrails) starts here. History is unaffected. */
  planStartDate?: string;
  /** Rest timer after a ticked set, seconds. 0 = off. */
  restSec?: number;
}

export interface Meta {
  migratedFromV1At?: number;
  v1Counts?: Record<string, number>;
  lastBackupAt?: number;
  /** Post-run stretches pinned to Today for this evening. */
  eveningStretch?: { date: string; long: boolean };
  /** Guardrail banner id → day it was dismissed. */
  dismissed?: Record<string, string>;
}

export interface DB {
  schemaVersion: number;
  logs: Log[];
  settings: Settings;
  meta: Meta;
}
