// Carried over verbatim from v1 (GYM_PLANS, LIFT_TARGETS). Edit with care.
import type { GymPlan } from "../types";

export const GYM_PLANS: Record<string, GymPlan> = {
  "Push Day": {
    "split": "push",
    "variant": "A",
    "muscles": "Chest · Shoulders · Triceps",
    "exercises": [
      {
        "name": "Incline Barbell Bench Press",
        "sets": "1 warm-up + 4×10",
        "weight": "Start ~45kg",
        "note": "Control the eccentric (3s down)"
      },
      {
        "name": "Flat Dumbbell Bench Press",
        "sets": "3×10",
        "weight": "20kg/hand",
        "note": "Full ROM, pause at bottom"
      },
      {
        "name": "Seated DB Shoulder Press",
        "sets": "3×10",
        "weight": "10–12kg",
        "note": "Don't flare elbows too wide"
      },
      {
        "name": "Lateral Raises",
        "sets": "4×15",
        "weight": "6–8kg",
        "note": "Slow and controlled"
      },
      {
        "name": "Cable Tricep Pushdown (rope)",
        "sets": "3×12",
        "weight": "24–28kg",
        "note": "Flare hands at bottom"
      },
      {
        "name": "Overhead DB Tricep Extension",
        "sets": "3×12",
        "weight": "12–16kg",
        "note": "Great for tricep long head"
      }
    ]
  },
  "Push Day B": {
    "split": "push",
    "variant": "B",
    "muscles": "Chest · Shoulders · Triceps",
    "exercises": [
      {
        "name": "Smith Machine Bench Press",
        "sets": "4×10",
        "weight": "~50kg",
        "note": "Use smith if bench is taken"
      },
      {
        "name": "Incline Dumbbell Press",
        "sets": "3×12",
        "weight": "18–20kg/h",
        "note": "30° incline"
      },
      {
        "name": "Arnold Press",
        "sets": "3×10",
        "weight": "10–12kg",
        "note": "Full shoulder activation"
      },
      {
        "name": "Cable Lateral Raises",
        "sets": "3×15",
        "weight": "6–8kg",
        "note": "Constant tension"
      },
      {
        "name": "Tricep Pushdown (bar)",
        "sets": "3×12",
        "weight": "26–30kg",
        "note": ""
      },
      {
        "name": "Dips",
        "sets": "3×max",
        "weight": "Bodyweight",
        "note": "Lean forward for chest focus"
      }
    ]
  },
  "Pull Day": {
    "split": "pull",
    "variant": "A",
    "muscles": "Back · Biceps · Rear Delts",
    "exercises": [
      {
        "name": "Lat Pulldown",
        "sets": "1 warm-up + 4×10",
        "weight": "60→65kg",
        "note": "Drive elbows down"
      },
      {
        "name": "Bent Over Barbell Row",
        "sets": "4×10",
        "weight": "40–50kg",
        "note": "Hinge at hips, neutral spine"
      },
      {
        "name": "Seated Cable Row",
        "sets": "3×12",
        "weight": "40–50kg",
        "note": "Mid-back thickness"
      },
      {
        "name": "Face Pull (cable)",
        "sets": "3×15",
        "weight": "20–24kg",
        "note": "External rotate at peak"
      },
      {
        "name": "Weighted Back Extension",
        "sets": "3×12",
        "weight": "10–15kg",
        "note": "Don't hyperextend"
      },
      {
        "name": "Dumbbell Hammer Curls",
        "sets": "3×12",
        "weight": "10–12kg",
        "note": ""
      },
      {
        "name": "EZ Bar / Barbell Curl",
        "sets": "3×10",
        "weight": "20–25kg",
        "note": "Preacher replacement"
      }
    ]
  },
  "Pull Day B": {
    "split": "pull",
    "variant": "B",
    "muscles": "Back · Biceps · Rear Delts",
    "exercises": [
      {
        "name": "Wide Grip Lat Pulldown",
        "sets": "4×10",
        "weight": "55–65kg",
        "note": "Stretch lats at top"
      },
      {
        "name": "Single Arm DB Row",
        "sets": "3×10 ea",
        "weight": "20–24kg",
        "note": "Full ROM, drive elbow back"
      },
      {
        "name": "Cable Straight Arm Pulldown",
        "sets": "3×15",
        "weight": "light",
        "note": "Lat isolation"
      },
      {
        "name": "Face Pull",
        "sets": "3×15",
        "weight": "22–26kg",
        "note": ""
      },
      {
        "name": "Incline Dumbbell Curl",
        "sets": "3×12",
        "weight": "10–12kg",
        "note": "Stretches bicep long head"
      },
      {
        "name": "Hammer Curls",
        "sets": "3×12",
        "weight": "10–14kg",
        "note": ""
      },
      {
        "name": "Back Extension",
        "sets": "3×12",
        "weight": "10kg",
        "note": ""
      }
    ]
  },
  "Legs Day": {
    "split": "legs",
    "variant": "A",
    "muscles": "Quads · Hamstrings · Glutes · Calves",
    "exercises": [
      {
        "name": "Smith Machine Squat",
        "sets": "1 warm-up + 4×10",
        "weight": "40–50kg",
        "note": "Feet fwd, depth to parallel"
      },
      {
        "name": "Goblet Squat / Leg Press",
        "sets": "3×12",
        "weight": "16–20kg DB",
        "note": "Build form first"
      },
      {
        "name": "Leg Extension Machine",
        "sets": "3×15",
        "weight": "Light–mod",
        "note": "Pause at peak"
      },
      {
        "name": "Standing Leg Curl Machine",
        "sets": "3×12 ea",
        "weight": "Light–mod",
        "note": "Control eccentric"
      },
      {
        "name": "Romanian Deadlift (DB)",
        "sets": "3×10",
        "weight": "20–24kg/h",
        "note": "Hinge, stretch hammies"
      },
      {
        "name": "Standing Calf Raise",
        "sets": "4×15",
        "weight": "BW or loaded",
        "note": "Full ROM, pause top + bottom"
      }
    ]
  }
};

/** Target working weight (kg) per exercise for training phases Ph1–Ph4. */
export const LIFT_TARGETS: Record<string, { ph: string; kg: number }[]> = {"Incline Barbell Bench Press":[{"ph":"Ph1","kg":45},{"ph":"Ph2","kg":50},{"ph":"Ph3","kg":60},{"ph":"Ph4","kg":70}],"Flat Dumbbell Bench Press":[{"ph":"Ph1","kg":18},{"ph":"Ph2","kg":20},{"ph":"Ph3","kg":24},{"ph":"Ph4","kg":28}],"Seated DB Shoulder Press":[{"ph":"Ph1","kg":8},{"ph":"Ph2","kg":10},{"ph":"Ph3","kg":14},{"ph":"Ph4","kg":18}],"Lateral Raises":[{"ph":"Ph1","kg":6},{"ph":"Ph2","kg":8},{"ph":"Ph3","kg":10},{"ph":"Ph4","kg":12}],"Cable Tricep Pushdown (rope)":[{"ph":"Ph1","kg":22},{"ph":"Ph2","kg":26},{"ph":"Ph3","kg":30},{"ph":"Ph4","kg":34}],"Overhead DB Tricep Extension":[{"ph":"Ph1","kg":12},{"ph":"Ph2","kg":14},{"ph":"Ph3","kg":18},{"ph":"Ph4","kg":22}],"Smith Machine Bench Press":[{"ph":"Ph1","kg":45},{"ph":"Ph2","kg":50},{"ph":"Ph3","kg":60},{"ph":"Ph4","kg":70}],"Incline Dumbbell Press":[{"ph":"Ph1","kg":16},{"ph":"Ph2","kg":20},{"ph":"Ph3","kg":24},{"ph":"Ph4","kg":28}],"Arnold Press":[{"ph":"Ph1","kg":8},{"ph":"Ph2","kg":10},{"ph":"Ph3","kg":14},{"ph":"Ph4","kg":18}],"Cable Lateral Raises":[{"ph":"Ph1","kg":6},{"ph":"Ph2","kg":8},{"ph":"Ph3","kg":10},{"ph":"Ph4","kg":12}],"Tricep Pushdown (bar)":[{"ph":"Ph1","kg":24},{"ph":"Ph2","kg":28},{"ph":"Ph3","kg":32},{"ph":"Ph4","kg":36}],"Dips":[{"ph":"Ph1","kg":0},{"ph":"Ph2","kg":0},{"ph":"Ph3","kg":5},{"ph":"Ph4","kg":10}],"Lat Pulldown":[{"ph":"Ph1","kg":55},{"ph":"Ph2","kg":60},{"ph":"Ph3","kg":72},{"ph":"Ph4","kg":82}],"Bent Over Barbell Row":[{"ph":"Ph1","kg":35},{"ph":"Ph2","kg":45},{"ph":"Ph3","kg":55},{"ph":"Ph4","kg":65}],"Seated Cable Row":[{"ph":"Ph1","kg":35},{"ph":"Ph2","kg":45},{"ph":"Ph3","kg":55},{"ph":"Ph4","kg":65}],"Face Pull (cable)":[{"ph":"Ph1","kg":18},{"ph":"Ph2","kg":22},{"ph":"Ph3","kg":26},{"ph":"Ph4","kg":30}],"Weighted Back Extension":[{"ph":"Ph1","kg":8},{"ph":"Ph2","kg":12},{"ph":"Ph3","kg":16},{"ph":"Ph4","kg":20}],"Dumbbell Hammer Curls":[{"ph":"Ph1","kg":10},{"ph":"Ph2","kg":12},{"ph":"Ph3","kg":14},{"ph":"Ph4","kg":16}],"EZ Bar / Barbell Curl":[{"ph":"Ph1","kg":18},{"ph":"Ph2","kg":22},{"ph":"Ph3","kg":27},{"ph":"Ph4","kg":32}],"Wide Grip Lat Pulldown":[{"ph":"Ph1","kg":50},{"ph":"Ph2","kg":58},{"ph":"Ph3","kg":68},{"ph":"Ph4","kg":78}],"Single Arm DB Row":[{"ph":"Ph1","kg":18},{"ph":"Ph2","kg":22},{"ph":"Ph3","kg":26},{"ph":"Ph4","kg":30}],"Face Pull":[{"ph":"Ph1","kg":18},{"ph":"Ph2","kg":22},{"ph":"Ph3","kg":26},{"ph":"Ph4","kg":30}],"Incline Dumbbell Curl":[{"ph":"Ph1","kg":8},{"ph":"Ph2","kg":10},{"ph":"Ph3","kg":12},{"ph":"Ph4","kg":14}],"Hammer Curls":[{"ph":"Ph1","kg":10},{"ph":"Ph2","kg":12},{"ph":"Ph3","kg":14},{"ph":"Ph4","kg":16}],"Back Extension":[{"ph":"Ph1","kg":0},{"ph":"Ph2","kg":8},{"ph":"Ph3","kg":12},{"ph":"Ph4","kg":16}],"Cable Straight Arm Pulldown":[{"ph":"Ph1","kg":18},{"ph":"Ph2","kg":24},{"ph":"Ph3","kg":30},{"ph":"Ph4","kg":36}],"Smith Machine Squat":[{"ph":"Ph1","kg":40},{"ph":"Ph2","kg":55},{"ph":"Ph3","kg":70},{"ph":"Ph4","kg":85}],"Goblet Squat / Leg Press":[{"ph":"Ph1","kg":16},{"ph":"Ph2","kg":20},{"ph":"Ph3","kg":26},{"ph":"Ph4","kg":32}],"Leg Extension Machine":[{"ph":"Ph1","kg":20},{"ph":"Ph2","kg":30},{"ph":"Ph3","kg":40},{"ph":"Ph4","kg":50}],"Standing Leg Curl Machine":[{"ph":"Ph1","kg":15},{"ph":"Ph2","kg":22},{"ph":"Ph3","kg":30},{"ph":"Ph4","kg":38}],"Romanian Deadlift (DB)":[{"ph":"Ph1","kg":18},{"ph":"Ph2","kg":22},{"ph":"Ph3","kg":28},{"ph":"Ph4","kg":34}],"Standing Calf Raise":[{"ph":"Ph1","kg":0},{"ph":"Ph2","kg":20},{"ph":"Ph3","kg":40},{"ph":"Ph4","kg":60}]};
