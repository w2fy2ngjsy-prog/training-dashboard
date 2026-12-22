import { ChevronRight } from "lucide-react";
import { Sheet } from "../components/Sheet";
import { LOG_ICON, STROKE, TypeIcon } from "../components/icons";
import { draftStore, gymOpenStore, openSheet, closeSheet, type SheetState } from "../lib/ui";
import type { LogType } from "../types";

const OPTIONS: { type: Exclude<LogType, "mobility">; label: string; sub: string }[] = [
  { type: "run", label: "Run", sub: "Distance, time, effort, pain check" },
  { type: "gym", label: "Gym", sub: "Push, Pull or Legs session" },
  { type: "surf", label: "Surf", sub: "Spot, board, time in the water" },
  { type: "weight", label: "Bodyweight", sub: "Weigh-in" },
  { type: "flex", label: "Flexibility check", sub: "Toe touch and front splits, every 2 weeks" },
];

export function openLogger(type: Exclude<LogType, "mobility">) {
  if (type === "gym") {
    if (draftStore.get()) { closeSheet(); gymOpenStore.set(true); }
    else openSheet({ kind: "gymPick" });
    return;
  }
  openSheet({ kind: type } as SheetState);
}

export function LogSheet() {
  const inProgress = draftStore.use();
  return (
    <Sheet title="Log activity" onClose={closeSheet}>
      <div className="list">
        {OPTIONS.map((o) => (
          <button className="row" key={o.type} onClick={() => openLogger(o.type)}>
            <TypeIcon icon={LOG_ICON[o.type]} accent />
            <div className="row-main">
              <div className="row-title">{o.label}</div>
              <div className="row-sub">{o.type === "gym" && inProgress && !inProgress.editing ? "Workout in progress · resume" : o.sub}</div>
            </div>
            <ChevronRight size={18} strokeWidth={STROKE} color="var(--text-3)" />
          </button>
        ))}
      </div>
    </Sheet>
  );
}
