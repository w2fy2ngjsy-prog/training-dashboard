import { Sheet } from "../components/Sheet";
import { LOG_ICON, TypeIcon } from "../components/icons";
import type { LogType } from "../types";

const OPTIONS: { type: LogType; label: string; sub: string }[] = [
  { type: "run", label: "Run", sub: "Distance, time, effort, pain check" },
  { type: "gym", label: "Gym", sub: "Push, Pull or Legs session" },
  { type: "surf", label: "Surf", sub: "Spot, board, time in the water" },
  { type: "weight", label: "Bodyweight", sub: "Morning weigh-in" },
];

export function LogSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet title="Log activity" onClose={onClose}>
      <div className="list">
        {OPTIONS.map((o) => (
          <button className="row" key={o.type} aria-disabled="true" disabled>
            <TypeIcon icon={LOG_ICON[o.type]} accent />
            <div className="row-main">
              <div className="row-title">{o.label}</div>
              <div className="row-sub">{o.sub}</div>
            </div>
            <div className="row-trail" style={{ fontSize: 13 }}>Next update</div>
          </button>
        ))}
      </div>
    </Sheet>
  );
}
