import { ChevronDown, ChevronRight, Plus, X } from "lucide-react";
import { useState } from "react";
import { Segmented } from "../../components/form";
import { SESSION_ICON, STROKE, TypeIcon } from "../../components/icons";
import { Sheet } from "../../components/Sheet";
import { DEFAULT_WEEK, PREHAB_DAYS, S } from "../../data/defaults";
import { addDays, fmtDayShort, today, weekday, weekStart, WEEKDAYS_SHORT } from "../../lib/date";
import { latestVersion, sessionKey, withPlan } from "../../lib/plan";
import { setDB, useDB } from "../../lib/store";
import { closeSheet, toast } from "../../lib/ui";
import type { PlannedSession, WeekTemplate } from "../../types";

const PREHAB_LABEL = PREHAB_DAYS.map((i) => WEEKDAYS_SHORT[i]).join(" + ");
const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const ADD: PlannedSession[] = [S.run, S.push, S.pushB, S.pull, S.pullB, S.legs, S.surf, S.rest];
const RUN_LABELS: { label: string; s: PlannedSession }[] = [
  { label: "None", s: S.run }, { label: "Easy", s: S.easy }, { label: "Quality", s: S.quality },
  { label: "Long", s: S.long }, { label: "Garmin decides", s: S.garmin },
];

const clean = (w: WeekTemplate): WeekTemplate =>
  Object.fromEntries(Array.from({ length: 7 }, (_, i) => [i, (w[i] ?? []).filter((s) => s.kind !== "prehab")]));
const sig = (w: WeekTemplate) => Array.from({ length: 7 }, (_, i) => (w[i] ?? []).map(sessionKey).join(",")).join("|");

export function PlanEditSheet({ day }: { day?: number }) {
  const settings = useDB((d) => d.settings);
  const latest = latestVersion(settings);
  const [draft, setDraft] = useState<WeekTemplate>(() => clean(latest.week));
  const [open, setOpen] = useState<number | null>(day ?? null);
  const [when, setWhen] = useState<"this" | "next">("this");
  const t = today();
  const nextMon = addDays(weekStart(t), 7);
  const pending = latest.from > t;
  const changed = sig(draft) !== sig(clean(latest.week));
  const isDefault = sig(draft) === sig(DEFAULT_WEEK);

  const setDay = (i: number, list: PlannedSession[]) => setDraft((d) => ({ ...d, [i]: list }));
  const add = (i: number, s: PlannedSession) => {
    const list = draft[i] ?? [];
    // Rest is a day on its own; adding a session to a rest day replaces it.
    setDay(i, s.kind === "rest" ? [s] : [...list.filter((x) => x.kind !== "rest"), s]);
  };

  const save = () => {
    const from = when === "this" ? t : nextMon;
    setDB((d) => ({ ...d, settings: withPlan(d.settings, draft, from) }));
    toast(when === "this" ? "Plan updated from today" : `New plan starts ${fmtDayShort(nextMon)}`);
    closeSheet();
  };

  return (
    <Sheet
      title="Weekly plan"
      onClose={closeSheet}
      footer={
        <div style={{ display: "grid", gap: 12 }}>
          <Segmented value={when} onChange={setWhen}
            options={[{ value: "this", label: "This week" }, { value: "next", label: "From next week" }]} />
          <button className="btn btn-primary btn-block" disabled={!changed} onClick={save}>
            {changed ? (when === "this" ? "Save · applies from today" : `Save · starts ${fmtDayShort(nextMon)}`) : "No changes"}
          </button>
        </div>
      }
    >
      <p className="row-sub" style={{ margin: "0 4px 12px" }}>
        {pending
          ? `You’re editing the plan that starts ${fmtDayShort(latest.from)}. `
          : ""}
        Past days keep the plan they had. Mobility and prehab ({PREHAB_LABEL}) stay automatic.
      </p>
      <div className="list">
        {WEEKDAYS_SHORT.map((label, i) => {
          const items = draft[i] ?? [];
          const isOpen = open === i;
          return (
            <div key={label} className="plan-day">
              <button className={`week-row${weekday(t) === i ? " is-today" : ""}`} style={{ width: "100%", textAlign: "left" }}
                onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen}>
                <div className="week-day">{label}</div>
                <div className="week-items" style={{ display: "flex", alignItems: "center" }}>
                  <span style={{ flex: 1 }}>
                    {items.length === 0 ? <span className="opt">Rest</span> : items.map((s) => s.label).join(" + ")}
                  </span>
                  {isOpen ? <ChevronDown size={18} strokeWidth={STROKE} color="var(--text-3)" /> : <ChevronRight size={18} strokeWidth={STROKE} color="var(--text-3)" />}
                </div>
              </button>
              {isOpen && (
                <div className="plan-day-edit">
                  <div className="eyebrow" style={{ marginBottom: 8 }}>{DAY_NAMES[i]}</div>
                  {items.map((s, j) => (
                    <div key={j} className="plan-session">
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <TypeIcon icon={SESSION_ICON[s.kind]} accent={s.kind === "run"} />
                        <div className="row-title" style={{ flex: 1 }}>{s.label}</div>
                        <button className="icon-btn" style={{ width: 44, height: 44, background: "transparent" }} aria-label={`Remove ${s.label}`}
                          onClick={() => setDay(i, items.filter((_, k) => k !== j))}>
                          <X size={18} strokeWidth={STROKE} />
                        </button>
                      </div>
                      {s.kind === "run" && (
                        <div className="choice-wrap" style={{ marginTop: 8 }}>
                          {RUN_LABELS.map((o) => (
                            <button key={o.label} className="chip" aria-pressed={sessionKey(o.s) === sessionKey(s)}
                              onClick={() => setDay(i, items.map((x, k) => (k === j ? o.s : x)))}>
                              {o.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  <div className="choice-wrap" style={{ marginTop: items.length ? 12 : 0 }}>
                    {ADD.map((o) => (
                      <button key={o.label} className="chip chip-add" onClick={() => add(i, o)}>
                        <Plus size={16} strokeWidth={STROKE} /> {o.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {!isDefault && (
        <button className="btn btn-text btn-block" style={{ marginTop: 8 }} onClick={() => setDraft(clean(DEFAULT_WEEK))}>
          Reset to the default plan
        </button>
      )}
    </Sheet>
  );
}
