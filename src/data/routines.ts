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

/** Detail view: 2–3 short how-to steps and the most common mistake, per item. */
export const HOW_TO: Record<string, { steps: string[]; mistake: string }> = {
  "pr-calf": { steps: ["Hands on the wall at shoulder height, one foot well back.", "Back leg straight, heel pressed into the floor, toes pointing forward.", "Lean the hips toward the wall until you feel the upper calf."], mistake: "Letting the back heel lift or the foot turn out." },
  "pr-soleus": { steps: ["Same stance as the calf stretch, back foot a little closer.", "Bend the back knee forward over the toes.", "Keep the heel down; feel it low in the calf, near the Achilles."], mistake: "Heel coming up as the knee bends." },
  "pr-shin": { steps: ["Kneel with the tops of the feet flat on the floor.", "Sit back slowly toward the heels.", "Hands on the floor or thighs to control how deep you go."], mistake: "Dropping straight onto the heels with full weight." },
  "pr-couch": { steps: ["Back knee on a pad by the wall, shin and top of the foot up the wall.", "Front foot flat, knee over the ankle.", "Squeeze the back glute and bring the torso tall."], mistake: "Arching the lower back instead of tucking the pelvis." },
  "pr-fig4": { steps: ["Lie on your back, both knees bent.", "Cross one ankle over the opposite knee, foot flexed.", "Hold behind the supporting thigh and draw it toward your chest."], mistake: "Lifting the head and shoulders off the floor to pull." },
  "pr-legsup": { steps: ["Sit sideways to the wall, then swing your legs up as you lie back.", "Hips close to the wall, legs resting straight up it.", "Arms relaxed, breathe slowly."], mistake: "Hips too far from the wall, so the hamstrings pull." },
  "d-couch": { steps: ["Back knee on a pad by the wall, shin and top of the foot up the wall.", "Front foot flat, knee over the ankle.", "Squeeze the back glute, ribs down, torso tall."], mistake: "Arching the lower back instead of tucking the pelvis." },
  "d-pigeon": { steps: ["From all fours, bring one knee forward behind the wrist, shin angled across.", "Slide the other leg straight back, top of the foot down.", "Square the hips, then walk the hands forward to sink."], mistake: "Rolling onto the hip of the front leg instead of keeping hips level." },
  "d-dog": { steps: ["Hands shoulder-width, push the hips up and back.", "Long spine first, knees can bend.", "Press one heel down, then the other, slowly."], mistake: "Rounding the back to force straight legs." },
  "d-soleus": { steps: ["Face the wall, toes of one foot close to it.", "Bend that knee forward toward the wall.", "Heel stays down; move the foot back if the knee touches easily."], mistake: "Heel lifting as the knee goes forward." },
  "d-shin": { steps: ["Kneel with the tops of the feet flat.", "Sit back onto the heels.", "For more, lean back on your hands and lift the knees slightly."], mistake: "Forcing it when the ankle front feels sharp, not stretchy." },
  "d-thread": { steps: ["Start on all fours, hands under shoulders.", "Slide one arm under the body, palm up.", "Lower that shoulder and the side of your head to the floor."], mistake: "Letting the hips shift to the side instead of staying over the knees." },
  "d-sphinx": { steps: ["Lie on your front, elbows under the shoulders.", "Press the forearms down and lift the chest, long neck.", "Relax the glutes and let the belly soften."], mistake: "Squeezing the glutes and crunching the lower back." },
  "d-fold": { steps: ["Feet hip-width, knees soft.", "Fold from the hips and let the head hang.", "Hold opposite elbows and sway gently."], mistake: "Locking the knees and pulling yourself down." },
  "p-tib": { steps: ["Back and hips against a wall, heels about a foot forward.", "Lift the toes as high as you can.", "Lower slowly for 2 seconds."], mistake: "Rocking the body forward to help the toes up." },
  "p-calf-bent": { steps: ["Stand tall, knees bent about 30°.", "Rise onto the balls of the feet keeping the knees bent.", "Lower over 2 seconds."], mistake: "Straightening the knees on the way up." },
  "p-calf-single": { steps: ["Stand on one foot on a step edge, fingertips on the wall.", "Rise as high as you can.", "Lower slowly below the step level."], mistake: "Bouncing at the bottom." },
  "p-balance": { steps: ["Stand on one leg, knee soft.", "Tall posture, eyes on a point ahead.", "Close your eyes when it gets easy."], mistake: "Locking the standing knee." },
  "s-fold": { steps: ["Start with soft knees, fold from the hips.", "Let the head and arms hang.", "Slowly straighten the knees only as far as feels mild."], mistake: "Bouncing to get deeper." },
  "s-pike": { steps: ["Sit tall, legs straight together, toes pulled back.", "Hinge forward from the hips with a long back.", "Reach toward the feet without rounding hard."], mistake: "Rounding the upper back to reach further." },
  "s-cr": { steps: ["Lie on your back, strap round one foot, leg straight up.", "Press the leg into the strap for 5 s at about a third of your effort.", "Relax, then pull the leg a little closer for 10 s. Repeat 4 times."], mistake: "Pressing hard or yanking the leg in after the contraction." },
  "s-half": { steps: ["Kneel, then straighten the front leg, heel down, toes up.", "Hips stacked over the back knee and facing forward.", "Hinge forward with a long back, hands on the floor or blocks."], mistake: "Letting the hip of the front leg drift back." },
  "s-lunge": { steps: ["Back knee down, front knee over the ankle.", "Tuck the pelvis and squeeze the back glute.", "Shift the hips forward until the front of the back hip stretches."], mistake: "Arching the lower back instead of tucking the pelvis." },
  "s-lizard": { steps: ["From a low lunge, place both hands inside the front foot.", "Back knee down or up.", "Let the hips sink low and slow."], mistake: "Front knee collapsing inward." },
  "s-slide": { steps: ["Hands on blocks either side, front leg forward, back leg back.", "Slide the feet apart slowly, hips facing forward.", "Stop where it feels mild and breathe."], mistake: "Turning the hips open to the side to get lower." },
};
