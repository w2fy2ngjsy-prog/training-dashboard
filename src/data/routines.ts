export interface RoutineItem {
  id: string;
  name: string;
  cue: string;
  /** Seconds per side (if `sides`) or total. */
  sec: number;
  sides?: boolean;
  /** Repeat count (each set runs every side). */
  sets?: number;
  /** Rep-based item: shows this instead of a countdown and waits for "Done". */
  reps?: string;
  /** Run all sets on one side before switching (default alternates sides each set). */
  sidesBlocked?: boolean;
  /** Split each set into timed phases, e.g. contract 5 s then stretch 10 s. Seconds add up to `sec`. */
  phases?: { label: string; sec: number }[];
}

export const POST_RUN: RoutineItem[] = [
  { id: "pr-calf", name: "Straight-leg calf wall stretch", cue: "Hands on wall, back leg straight, heel down, lean in.", sec: 45, sides: true },
  { id: "pr-soleus", name: "Bent-knee soleus wall stretch", cue: "Same stance, bend the back knee, keep the heel down.", sec: 45, sides: true },
  { id: "pr-shin", name: "Kneeling shin stretch", cue: "Kneel with tops of feet flat, sit back gently onto heels.", sec: 45 },
  { id: "pr-couch", name: "Couch stretch", cue: "Back knee against the wall, squeeze the glute, stay tall.", sec: 45, sides: true },
  { id: "pr-fig4", name: "Figure-4 glute stretch", cue: "On your back, ankle over knee, pull the thigh in.", sec: 45, sides: true },
];

export const LEGS_UP: RoutineItem = {
  id: "pr-legsup", name: "Legs up the wall", cue: "Lie back, legs resting up the wall, breathe slowly.", sec: 120,
};

export const DAILY: RoutineItem[] = [
  { id: "d-couch", name: "Couch stretch", cue: "Back knee against the wall, squeeze the glute, ribs down.", sec: 60, sides: true },
  { id: "d-pigeon", name: "Pigeon pose", cue: "Front shin across, hips square, sink forward slowly.", sec: 60, sides: true },
  { id: "d-dog", name: "Downward dog, pedal heels", cue: "Hips high, press one heel down then the other.", sec: 45 },
  { id: "d-soleus", name: "Bent-knee soleus wall stretch", cue: "Toes to the wall, bend the knee forward, heel stays down.", sec: 45, sides: true },
  { id: "d-shin", name: "Kneeling shin stretch", cue: "Tops of feet flat, sit back onto heels, lift knees slightly for more.", sec: 45 },
  { id: "d-thread", name: "Thread the needle", cue: "On all fours, slide one arm under, rest shoulder and temple down.", sec: 30, sides: true },
  { id: "d-sphinx", name: "Sphinx / cobra", cue: "Elbows under shoulders, long spine, relax the glutes.", sec: 45 },
  { id: "d-fold", name: "Standing forward fold", cue: "Soft knees, let the head hang, sway gently.", sec: 45 },
];

export const PREHAB: RoutineItem[] = [
  { id: "p-tib", name: "Tibialis raises", cue: "Back to the wall, heels forward, lift toes high, lower slowly.", sec: 0, reps: "2 × 15" },
  { id: "p-calf-bent", name: "Bent-knee calf raises", cue: "Knees bent, rise onto the balls of the feet, 2 s down.", sec: 0, reps: "2 × 15" },
  { id: "p-calf-single", name: "Single-leg calf raises", cue: "Full range on a step if you have one, slow on the way down.", sec: 0, reps: "2 × 10 per leg" },
  { id: "p-balance", name: "Single-leg balance", cue: "Soft knee, tall posture. Close your eyes when it gets easy.", sec: 30, sides: true, sets: 2 },
];

const GENTLE = "Mild stretch only, never pain. No bouncing.";

export const SPLITS: RoutineItem[] = [
  { id: "s-fold", name: "Standing forward fold", cue: `Knees soft, then straighten them slowly. ${GENTLE}`, sec: 60 },
  { id: "s-pike", name: "Seated pike stretch", cue: `Legs straight, toes pulled back, hinge from the hips with a long back. ${GENTLE}`, sec: 60 },
  {
    id: "s-cr", name: "Contract-relax hamstring", sec: 15, sides: true, sets: 4, sidesBlocked: true,
    cue: "Lying, strap or towel around the foot, leg straight. Press into the strap, then relax and ease further. Never pain.",
    phases: [{ label: "Press into the strap", sec: 5 }, { label: "Relax and pull further", sec: 10 }],
  },
  { id: "s-half", name: "Half splits", cue: `Back knee down, front leg straight, hips square. ${GENTLE}`, sec: 60, sides: true },
  { id: "s-lunge", name: "Low lunge / couch stretch", cue: `Stretch the back-leg hip flexor, squeeze the glute, hips square. ${GENTLE}`, sec: 60, sides: true },
  { id: "s-lizard", name: "Lizard pose", cue: `Front foot outside the hand, sink the hips low and slow. ${GENTLE}`, sec: 45, sides: true },
  { id: "s-slide", name: "Front split slides", cue: `On hands or blocks, slide only as far as comfortable, hips square. ${GENTLE}`, sec: 45, sides: true },
];

export const DEFAULT_SPLITS_DAYS = [0, 2, 4];

export const postRunItems = (long: boolean) => (long ? [...POST_RUN, LEGS_UP] : POST_RUN);

export const routineSeconds = (items: RoutineItem[]) =>
  items.reduce((a, i) => a + (i.reps ? 75 : i.sec * (i.sides ? 2 : 1) * (i.sets ?? 1)), 0);

/** Rounded minutes including short transitions between holds. */
export const routineMinutes = (items: RoutineItem[]) =>
  Math.round((routineSeconds(items) + items.length * 10) / 60);
