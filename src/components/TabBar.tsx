import { CalendarDays, History, PersonStanding, Plus, Target, type LucideIcon } from "lucide-react";
import { STROKE } from "./icons";

export type TabKey = "today" | "plan" | "mobility" | "history";

const TABS: { key: TabKey | "log"; label: string; Icon: LucideIcon }[] = [
  { key: "today", label: "Today", Icon: CalendarDays },
  { key: "plan", label: "Plan", Icon: Target },
  { key: "log", label: "Log", Icon: Plus },
  { key: "mobility", label: "Mobility", Icon: PersonStanding },
  { key: "history", label: "History", Icon: History },
];

export function TabBar({ tab, onTab, onLog }: { tab: TabKey; onTab: (t: TabKey) => void; onLog: () => void }) {
  return (
    <nav className="tabbar" aria-label="Main">
      <div className="tabbar-inner">
        {TABS.map(({ key, label, Icon }) =>
          key === "log" ? (
            <button key={key} className="tab-plus" onClick={onLog} aria-label="Log activity">
              <span><Plus size={24} strokeWidth={2.4} /></span>
            </button>
          ) : (
            <button
              key={key}
              className="tab"
              aria-current={tab === key ? "page" : undefined}
              onClick={() => onTab(key)}
            >
              <Icon size={24} strokeWidth={STROKE} />
              {label}
            </button>
          ),
        )}
      </div>
    </nav>
  );
}
