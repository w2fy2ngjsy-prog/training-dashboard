import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type TouchEvent } from "react";
import { logLine } from "../../components/ActivityCard";
import { LOG_ICON, SESSION_ICON, STROKE } from "../../components/icons";
import { addDays, daysBetween, parseDay, weekday, weekStart, WEEKDAYS_SHORT } from "../../lib/date";
import { fmtKm } from "../../lib/format";
import { planStart, weekPlan, weekSummary, type Slot } from "../../lib/plan";
import { useDB } from "../../lib/store";
import { openSheet, planWeekStore } from "../../lib/ui";
import type { Log } from "../../types";
import { openLog } from "../History";

const STATUS_TEXT: Partial<Record<Slot["status"], string>> = { missed: "Missed", skipped: "Skipped", paused: "Paused" };

const range = (week: string) => {
  const a = parseDay(week), b = parseDay(addDays(week, 6));
  const m = (d: Date) => d.toLocaleDateString("en-GB", { month: "short" });
  return a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.getDate()} ${m(b)}` : `${a.getDate()} ${m(a)} – ${b.getDate()} ${m(b)}`;
};

const relative = (n: number) =>
  n === 0 ? "This week" : n === -1 ? "Last week" : n === 1 ? "Next week" : n > 0 ? `In ${n} weeks` : `${-n} weeks ago`;

/** Plan → week section: browse weeks with ‹ › or a swipe, planned vs done per day. */
export function WeekView({ today }: { today: string }) {
  const settings = useDB((d) => d.settings);
  const logs = useDB((d) => d.logs);
  const nav = planWeekStore.use();
  const thisWeek = weekStart(today);
  const week = nav?.week ?? thisWeek;
  const offset = Math.round(daysBetween(thisWeek, week) / 7);
  const [dir, setDir] = useState<"l" | "r" | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const go = (n: number) => { setDir(n > 0 ? "l" : "r"); planWeekStore.set({ week: addDays(week, n * 7) }); };
  const home = () => { setDir(offset > 0 ? "r" : "l"); planWeekStore.set(null); };

  // Opened from a Today week-strip tap: bring the week into view.
  useEffect(() => {
    if (nav?.day) ref.current?.scrollIntoView({ block: "start" });
  }, [nav?.day]);

  const summary = useMemo(() => weekSummary(settings, logs, week, today), [settings, logs, week, today]);
  const items = useMemo(() => weekPlan(settings, week), [settings, week]);
  const byId = new Map(summary.slots.map((s) => [s.id, s]));
  const logById = useMemo(() => new Map(logs.map((l) => [l.id, l])), [logs]);
  const from = planStart(settings);

  const goal = settings.goals.find((g) => g.id === settings.activeGoalId);
  const psWeek = settings.planStartDate ? weekStart(settings.planStartDate) : null;
  const weekNo = psWeek ? Math.round(daysBetween(psWeek, week) / 7) + 1 : null;
  const total = psWeek && goal && goal.date >= psWeek ? Math.round(daysBetween(psWeek, weekStart(goal.date)) / 7) + 1 : null;
  const weekLabel = weekNo == null ? "" : weekNo < 1 ? "Before plan start" : total && weekNo <= total ? `Week ${weekNo} of ${total}` : `Week ${weekNo}`;

  const onTouchStart = (e: TouchEvent) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const onTouchEnd = (e: TouchEvent) => {
    const t = touch.current; touch.current = null;
    if (!t) return;
    const dx = e.changedTouches[0].clientX - t.x, dy = e.changedTouches[0].clientY - t.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  };

  const bonusN = summary.bonus.filter((l) => l.date >= from).length;

  return (
    <div ref={ref} style={{ scrollMarginTop: 8 }}>
      <div className="section-head">
        <h2 className="section-title">{relative(offset)}</h2>
        {offset !== 0 && <button className="link" onClick={home}>This week</button>}
      </div>
      <div onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} style={{ touchAction: "pan-y" }}>
        <section className="card">
          <div className="week-nav">
            <button className="icon-btn" onClick={() => go(-1)} aria-label="Previous week"><ChevronLeft size={22} strokeWidth={STROKE} /></button>
            <div style={{ textAlign: "center", minWidth: 0 }}>
              <div className="row-title num">{range(week)}</div>
              <div className="row-sub">{weekLabel || " "}</div>
            </div>
            <button className="icon-btn" onClick={() => go(1)} aria-label="Next week"><ChevronRight size={22} strokeWidth={STROKE} /></button>
          </div>
          <div className="divider" />
          <div key={week} className={dir ? `slide-${dir}` : undefined} style={{ display: "flex", gap: 24 }}>
            <div className="stat"><div className="v num">{fmtKm(summary.km)}<small>km</small></div><div className="l">Running</div></div>
            <div className="stat"><div className="v num">{summary.done}<small>/ {summary.planned}</small></div><div className="l">Sessions done</div></div>
            {summary.missed > 0 && <div className="stat"><div className="v num">{summary.missed}</div><div className="l">Missed</div></div>}
            {bonusN > 0 && <div className="stat"><div className="v num">+{bonusN}</div><div className="l">Bonus</div></div>}
          </div>
        </section>

        <div key={week} className={`list week-days${dir ? ` slide-${dir}` : ""}`} style={{ marginTop: 8 }}>
          {WEEKDAYS_SHORT.map((label, i) => {
            const d = addDays(week, i);
            const before = d < from;
            const planned = before ? [] : items.filter((it) => it.day === d);
            const extra = summary.bonus.filter((l) => l.date === d);
            const hl = nav?.day === d;
            return (
              <div key={d} className={`wd${d === today ? " is-today" : ""}${hl ? " hl" : ""}`}>
                <div className="wd-date">
                  <div>{label}</div>
                  <div className="num">{parseDay(d).getDate()}</div>
                </div>
                <div className="wd-items">
                  {planned.map((it) => {
                    const slot = byId.get(it.id);
                    if (it.session.kind === "rest") return <div key={it.id} className="wd-rest">Rest</div>;
                    const log = slot?.logId ? logById.get(slot.logId) : undefined;
                    const Icon = SESSION_ICON[it.session.kind];
                    const status = slot?.status ?? "planned";
                    const sub = log
                      ? logLine(log) + (log.date !== d ? ` · ${WEEKDAYS_SHORT[weekday(log.date)]}` : "")
                      : it.movedFrom ? `Moved from ${WEEKDAYS_SHORT[weekday(it.movedFrom)]}` : "";
                    return (
                      <button key={it.id} className={`wd-item ${status}`}
                        onClick={() => (log ? openLog(log) : openSheet({ kind: "session", day: d, id: it.id }))}>
                        <Icon size={16} strokeWidth={STROKE} className="wd-icon" />
                        <span className="row-main">
                          <span className="wd-title">{it.session.label}</span>
                          {sub && <span className="wd-sub">{sub}</span>}
                        </span>
                        {status === "done"
                          ? <span className="status-done"><Check size={15} strokeWidth={2.6} />Done</span>
                          : STATUS_TEXT[status] && <span className="wd-status">{STATUS_TEXT[status]}</span>}
                      </button>
                    );
                  })}
                  {extra.map((l: Log) => {
                    const Icon = LOG_ICON[l.type];
                    return (
                      <button key={l.id} className="wd-item done" onClick={() => openLog(l)}>
                        <Icon size={16} strokeWidth={STROKE} className="wd-icon" />
                        <span className="row-main"><span className="wd-title">{logLine(l)}</span></span>
                        {!before && <span className="wd-status bonus">Bonus</span>}
                      </button>
                    );
                  })}
                  {planned.length === 0 && extra.length === 0 && (
                    <div className="wd-rest">{before ? "Before plan start" : "Rest"}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
