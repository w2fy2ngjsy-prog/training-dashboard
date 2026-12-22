import { ChevronUp } from "lucide-react";
import { useState } from "react";
import { STROKE } from "./components/icons";
import { TabBar, type TabKey } from "./components/TabBar";
import { weekStart } from "./lib/date";
import { planTitle } from "./lib/gym";
import { draftStore, gymOpenStore, mobilityTabStore, openSheet, planWeekStore, sheetStore, toastStore } from "./lib/ui";
import { FlexSheet } from "./screens/forms/FlexSheet";
import { MobilityEntrySheet } from "./screens/forms/MobilityEntrySheet";
import { RunSheet } from "./screens/forms/RunSheet";
import { SurfSheet } from "./screens/forms/SurfSheet";
import { WeightSheet } from "./screens/forms/WeightSheet";
import { GymPickSheet } from "./screens/gym/GymPickSheet";
import { GymSession } from "./screens/gym/GymSession";
import { History } from "./screens/History";
import { LogSheet } from "./screens/LogSheet";
import { Mobility } from "./screens/Mobility";
import { Plan } from "./screens/Plan";
import { PostRunSheet } from "./screens/PostRunSheet";
import { SettingsSheet } from "./screens/SettingsSheet";
import { StretchSheet } from "./screens/StretchSheet";
import { Today } from "./screens/Today";
import { GoalSheet } from "./screens/plan/GoalSheet";
import { PauseSheet } from "./screens/plan/PauseSheet";
import { PlanEditSheet } from "./screens/plan/PlanEditSheet";
import { SessionSheet } from "./screens/plan/SessionSheet";
import { ExerciseSheet } from "./screens/progress/ExerciseSheet";

function SheetHost() {
  const s = sheetStore.use();
  if (!s) return null;
  switch (s.kind) {
    case "log": return <LogSheet />;
    case "settings": return <SettingsSheet onClose={() => sheetStore.set(null)} />;
    case "gymPick": return <GymPickSheet />;
    case "run": return <RunSheet key={s.id ?? "new"} id={s.id} />;
    case "surf": return <SurfSheet key={s.id ?? "new"} id={s.id} />;
    case "weight": return <WeightSheet key={s.id ?? "new"} id={s.id} />;
    case "flex": return <FlexSheet key={s.id ?? "new"} id={s.id} />;
    case "mobilityEntry": return <MobilityEntrySheet id={s.id} />;
    case "postrun": return <PostRunSheet long={s.long} evening={s.evening} />;
    case "goal": return <GoalSheet key={s.id ?? "new"} id={s.id} />;
    case "planEdit": return <PlanEditSheet day={s.day} />;
    case "pause": return <PauseSheet key={s.id ?? "new"} id={s.id} />;
    case "session": return <SessionSheet day={s.day} id={s.id} />;
    case "exercise": return <ExerciseSheet name={s.name} />;
    case "stretch": return <StretchSheet id={s.id} onClose={() => sheetStore.set(s.back ?? null)} />;
  }
}

function Toast() {
  const msg = toastStore.use();
  return msg ? <div className="toast" role="status" key={msg}>{msg}</div> : null;
}

export default function App() {
  const [tab, setTab] = useState<TabKey>("today");
  const draft = draftStore.use();
  const gymOpen = gymOpenStore.use();

  const go = (t: TabKey) => { if (t === "plan") planWeekStore.set(null); setTab(t); window.scrollTo(0, 0); };
  const goWeek = (day: string) => { planWeekStore.set({ week: weekStart(day), day }); setTab("plan"); window.scrollTo(0, 0); };
  const openLog = () => openSheet({ kind: "log" });

  return (
    <div className="app">
      {tab === "today" && <Today key="today" onSettings={() => openSheet({ kind: "settings" })} onPlan={() => go("plan")} onPlanDay={goWeek} onMobility={(r) => { mobilityTabStore.set(r); go("mobility"); }} />}
      {tab === "plan" && <Plan key="plan" />}
      {tab === "mobility" && <Mobility key="mobility" />}
      {tab === "history" && <History key="history" onLog={openLog} />}

      {draft && !gymOpen && (
        <button className="resume-bar" onClick={() => gymOpenStore.set(true)}>
          <span className="dot" />
          <span className="row-main">
            <span className="row-title" style={{ display: "block" }}>
              {draft.editing ? "Editing workout" : `${draft.plan ? planTitle(draft.plan) : "Workout"} in progress`}
            </span>
          </span>
          <span className="row-trail" style={{ color: "var(--accent)", fontWeight: 600 }}>
            Resume <ChevronUp size={18} strokeWidth={STROKE} />
          </span>
        </button>
      )}

      <TabBar tab={tab} onTab={go} onLog={openLog} />
      {draft && gymOpen && <GymSession draft={draft} />}
      <SheetHost />
      <Toast />
    </div>
  );
}
