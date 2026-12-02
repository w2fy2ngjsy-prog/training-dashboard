import { useState } from "react";
import { TabBar, type TabKey } from "./components/TabBar";
import { History } from "./screens/History";
import { LogSheet } from "./screens/LogSheet";
import { Mobility } from "./screens/Mobility";
import { Plan } from "./screens/Plan";
import { SettingsSheet } from "./screens/SettingsSheet";
import { Today } from "./screens/Today";

export default function App() {
  const [tab, setTab] = useState<TabKey>("today");
  const [sheet, setSheet] = useState<"log" | "settings" | null>(null);

  const go = (t: TabKey) => { setTab(t); window.scrollTo(0, 0); };
  const openLog = () => setSheet("log");

  return (
    <div className="app">
      {tab === "today" && <Today key="today" onSettings={() => setSheet("settings")} onPlan={() => go("plan")} />}
      {tab === "plan" && <Plan key="plan" />}
      {tab === "mobility" && <Mobility key="mobility" />}
      {tab === "history" && <History key="history" onLog={openLog} />}

      <TabBar tab={tab} onTab={go} onLog={openLog} />

      {sheet === "log" && <LogSheet onClose={() => setSheet(null)} />}
      {sheet === "settings" && <SettingsSheet onClose={() => setSheet(null)} />}
    </div>
  );
}
