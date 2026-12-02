import { Dumbbell } from "lucide-react";
import { useMemo } from "react";
import { TypeIcon } from "../../components/icons";
import { Sheet } from "../../components/Sheet";
import { GYM_PLANS } from "../../data/gymPlans";
import { fmtRelative, today, weekday } from "../../lib/date";
import { planTitle, startWorkout } from "../../lib/gym";
import { lastDoneByPlan } from "../../lib/logs";
import { getDB, useDB } from "../../lib/store";
import { closeSheet } from "../../lib/ui";

export function GymPickSheet() {
  const logs = useDB((d) => d.logs);
  const template = useDB((d) => d.settings.weekTemplate);
  const last = useMemo(() => lastDoneByPlan(logs), [logs]);
  const plannedSplit = (template[weekday(today())] ?? []).find((s) => s.kind === "gym")?.split;

  const start = (plan: string) => {
    closeSheet();
    startWorkout(plan, getDB().logs);
  };

  return (
    <Sheet title="Start workout" onClose={closeSheet}>
      <div className="list">
        {Object.entries(GYM_PLANS).map(([name, p]) => (
          <button className="row" key={name} onClick={() => start(name)}>
            <TypeIcon icon={Dumbbell} accent={p.split === plannedSplit} />
            <div className="row-main">
              <div className="row-title">{planTitle(name)}</div>
              <div className="row-sub">
                {p.muscles} · {last[name] ? `Last: ${fmtRelative(last[name])}` : "Not done yet"}
              </div>
            </div>
            {p.split === plannedSplit && <span className="pr-badge">Today</span>}
          </button>
        ))}
      </div>
    </Sheet>
  );
}
