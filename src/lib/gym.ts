import { GYM_PLANS } from "../data/gymPlans";
import type { GymLog, Log } from "../types";
import { today } from "./date";
import { newId, plannedSetCount, previousSets } from "./logs";
import { draftStore, gymOpenStore, type DraftSet, type GymDraft } from "./ui";

/** "Push Day B" → "Push B", "Legs Day" → "Legs". */
export const planTitle = (plan: string) => plan.replace(/ Day/, "");

const emptySets = (n: number): DraftSet[] => Array.from({ length: n }, () => ({ kg: "", reps: "", done: false }));

export function setsFor(logs: Log[], name: string, spec?: string): DraftSet[] {
  const prev = previousSets(logs, name);
  return emptySets(prev.length || (spec ? plannedSetCount(spec) : 3));
}

export function startWorkout(plan: string, logs: Log[]) {
  const p = GYM_PLANS[plan];
  const draft: GymDraft = {
    id: newId(), editing: false, plan, split: p.split, variant: p.variant,
    date: today(), startedAt: Date.now(),
    exercises: p.exercises.map((e) => ({ name: e.name, sets: setsFor(logs, e.name, e.sets) })),
  };
  draftStore.set(draft);
  gymOpenStore.set(true);
}

/** Open an existing gym log for editing. Returns false if another workout is in progress. */
export function editWorkout(log: GymLog): boolean {
  const cur = draftStore.get();
  if (cur && !(cur.editing && cur.id === log.id)) {
    if (cur.editing) draftStore.set(null);
    else { gymOpenStore.set(true); return false; }
  }
  if (!cur || cur.id !== log.id) {
    draftStore.set({
      id: log.id, editing: true, plan: log.plan, split: log.split, variant: log.variant ?? "A",
      date: log.date, startedAt: Date.now(), durationSec: log.durationSec, createdAt: log.createdAt, notes: log.notes,
      exercises: log.exercises.map((e) => ({
        name: e.name,
        sets: e.sets.map((s) => ({ kg: String(s.kg), reps: String(s.reps), done: true })),
      })),
    });
  }
  gymOpenStore.set(true);
  return true;
}
