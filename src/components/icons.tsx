import {
  Dumbbell, Footprints, HeartPulse, Moon, PersonStanding, Ruler, Scale, Waves, type LucideIcon,
} from "lucide-react";
import type { LogType, PlannedSession } from "../types";

/** One stroke width across the app. */
export const STROKE = 2;

export const LOG_ICON: Record<LogType, LucideIcon> = {
  run: Footprints,
  gym: Dumbbell,
  surf: Waves,
  weight: Scale,
  mobility: PersonStanding,
  flex: Ruler,
};

export const SESSION_ICON: Record<PlannedSession["kind"], LucideIcon> = {
  run: Footprints,
  gym: Dumbbell,
  surf: Waves,
  rest: Moon,
  prehab: HeartPulse,
};

export function TypeIcon({ icon: Icon, accent }: { icon: LucideIcon; accent?: boolean }) {
  return (
    <span className={`type-icon${accent ? " accent" : ""}`} aria-hidden>
      <Icon size={18} strokeWidth={STROKE} />
    </span>
  );
}
