import { Dumbbell } from "lucide-react";
import { useMemo } from "react";
import { TypeIcon } from "../../components/icons";
import { Sheet } from "../../components/Sheet";
import { GYM_PLANS } from "../../data/gymPlans";
import { fmtRelative, today } from "../../lib/date";
import { weekPlan } from "../../lib/plan";
import { planTitle, startWorkout } from "../../lib/gym";
import { lastDoneByPlan } from "../../lib/logs";
import { getDB, useDB } from "../../lib/store";
import { closeSheet } from "../../lib/ui";

export function GymPickSheet() {
  const logs = useDB((d) => d.logs);
  const settings = useDB((d) => d.settings);
  const last = useMemo(() => lastDoneByPlan(logs), [logs]);
  const t = today();
  const planned = weekPlan(settings, t).find((i) => i.day === t && i.session.kind === "gym" && !i.skipped)?.session;
  const isPlanned = (p: { split: string; variant: string }) => !!planned && p.split === planned.split && p.variant === (planned.variant ?? "A");

  const start = (plan: string) => {
    closeSheet();
    startWorkout(plan, getDB().logs);
  };

  return (
    <Sheet title="Start workout" onClose={closeSheet}>
      <div className="list">
        {Object.entries(GYM_PLANS).map(([name, p]) => (
          <button className="row" key={name} onClick={() => start(name)}>
            <TypeIcon icon={Dumbbell} accent={isPlanned(p)} />
            <div className="row-main">
              <div className="row-title">{planTitle(name)}</div>
              <div className="row-sub">
                {p.muscles} · {last[name] ? `Last: ${fmtRelative(last[name])}` : "Not done yet"}
              </div>
            </div>
            {isPlanned(p) && <span className="pr-badge">Today</span>}
          </button>
        ))}
      </div>
    </Sheet>
  );
}
