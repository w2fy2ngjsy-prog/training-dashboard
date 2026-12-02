export interface RoutineItem {
  id: string;
  name: string;
  cue: string;
  /** Seconds per side (if `sides`) or total. */
  sec: number;
  sides?: boolean;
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

export const postRunItems = (long: boolean) => (long ? [...POST_RUN, LEGS_UP] : POST_RUN);

export const routineSeconds = (items: RoutineItem[]) =>
  items.reduce((a, i) => a + i.sec * (i.sides ? 2 : 1), 0);

/** Rounded minutes including short transitions between holds. */
export const routineMinutes = (items: RoutineItem[]) =>
  Math.round((routineSeconds(items) + items.length * 10) / 60);
