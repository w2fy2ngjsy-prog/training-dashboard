import { ChevronRight, Download, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Sheet } from "../components/Sheet";
import { STROKE, TypeIcon } from "../components/icons";
import { exportBackup, planImport } from "../lib/backup";
import { setDB, useDB } from "../lib/store";
import { parseNum } from "../lib/logs";
import { Toggle } from "../components/form";

type Msg = { kind: "ok" | "err" | "info"; text: string } | null;

export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const meta = useDB((d) => d.meta);
  const logs = useDB((d) => d.logs);
  const fileRef = useRef<HTMLInputElement>(null);
  const weightGoal = useDB((d) => d.settings.weightGoal);
  const [target, setTarget] = useState(weightGoal?.target != null ? String(weightGoal.target) : "");
  const saveTarget = () => {
    const v = parseNum(target);
    if (target.trim() === "") {
      setDB((d) => ({ ...d, settings: { ...d.settings, weightGoal: undefined } }));
      return;
    }
    if (v == null || v < 30 || v > 250) { setTarget(weightGoal?.target != null ? String(weightGoal.target) : ""); return; }
    setDB((d) => {
      const first = d.logs.filter((l) => l.type === "weight").sort((a, b) => a.date.localeCompare(b.date))[0];
      const start = d.settings.weightGoal?.start ?? (first?.type === "weight" ? first.kg : v);
      return { ...d, settings: { ...d.settings, weightGoal: { start, target: v } } };
    });
  };
  const [msg, setMsg] = useState<Msg>(null);
  const sounds = useDB((d) => d.settings.sounds);
  const setSound = (k: "stretch" | "rest" | "flash", v: boolean) =>
    setDB((d) => ({ ...d, settings: { ...d.settings, sounds: { ...d.settings.sounds, [k]: v } } }));

  const onExport = async () => setMsg({ kind: "info", text: await exportBackup() });

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    const plan = planImport(await f.text());
    if (fileRef.current) fileRef.current.value = "";
    if (!plan.ok) return setMsg({ kind: "err", text: plan.error });
    if (!window.confirm(plan.summary)) return setMsg({ kind: "info", text: "Import cancelled." });
    plan.apply();
    setMsg({ kind: "ok", text: "Backup restored." });
  };

  const imported = logs.filter((l) => l.source === "v1").length;
  const lastBackup = meta.lastBackupAt ? new Date(meta.lastBackupAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Never";

  return (
    <Sheet title="Settings" onClose={onClose}>
      <h3 className="eyebrow" style={{ margin: "8px 4px" }}>Backup</h3>
      <div className="list">
        <button className="row" onClick={onExport}>
          <TypeIcon icon={Download} />
          <div className="row-main">
            <div className="row-title">Export backup</div>
            <div className="row-sub">Last backup: {lastBackup}</div>
          </div>
          <ChevronRight size={18} strokeWidth={STROKE} color="var(--text-3)" />
        </button>
        <button className="row" onClick={() => fileRef.current?.click()}>
          <TypeIcon icon={Upload} />
          <div className="row-main">
            <div className="row-title">Import backup</div>
            <div className="row-sub">Restore a backup file from this or the old app</div>
          </div>
          <ChevronRight size={18} strokeWidth={STROKE} color="var(--text-3)" />
        </button>
      </div>
      <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      {msg && <div className={`notice ${msg.kind === "info" ? "" : msg.kind}`}>{msg.text}</div>}

      <h3 className="eyebrow" style={{ margin: "24px 4px 8px" }}>Sounds</h3>
      <div style={{ display: "grid", gap: 8 }}>
        <Toggle label="Stretch timer sounds" sub="3-2-1 tick, ding after each hold, chime at the end"
          checked={sounds?.stretch !== false} onChange={(v) => setSound("stretch", v)} />
        <Toggle label="Rest timer sound" sub="3-2-1 tick and a “rest over” sound"
          checked={sounds?.rest !== false} onChange={(v) => setSound("rest", v)} />
        <Toggle label="Flash screen when rest ends" checked={sounds?.flash !== false} onChange={(v) => setSound("flash", v)} />
      </div>
      <p className="row-sub" style={{ margin: "8px 4px 0" }}>Plays with the silent switch on (iOS 17+). The app has to be open on screen.</p>

      <h3 className="eyebrow" style={{ margin: "24px 4px 8px" }}>Body</h3>
      <div className="list">
        <div className="row plain">
          <div className="row-main">
            <div className="row-title">Weight target</div>
            <div className="row-sub">Dashed line on the Body chart. Leave empty for none.</div>
          </div>
          <input
            className="input num" inputMode="decimal" aria-label="Weight target in kg" placeholder="kg"
            style={{ width: 88, height: 40, textAlign: "right" }}
            value={target}
            onChange={(e) => {
              const raw = e.target.value.replace(/[^\d.,]/g, "");
              setTarget(raw);
              // Save as soon as it's a plausible weight, so closing the sheet never loses it.
              const v = parseNum(raw);
              if (v != null && v >= 30 && v <= 250) {
                setDB((d) => {
                  const first = d.logs.filter((l) => l.type === "weight").sort((a, b) => a.date.localeCompare(b.date))[0];
                  const start = d.settings.weightGoal?.start ?? (first?.type === "weight" ? first.kg : v);
                  return { ...d, settings: { ...d.settings, weightGoal: { start, target: v } } };
                });
              }
            }}
            onBlur={saveTarget}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
          />
        </div>
      </div>

      <h3 className="eyebrow" style={{ margin: "24px 4px 8px" }}>Data</h3>
      <div className="list">
        <div className="row plain">
          <div className="row-main"><div className="row-title">Entries</div></div>
          <div className="row-trail num">{logs.length}</div>
        </div>
        <div className="row plain">
          <div className="row-main"><div className="row-title">Imported from old app</div></div>
          <div className="row-trail num">{imported}</div>
        </div>
      </div>
      <p className="row-sub" style={{ margin: "12px 4px 0" }}>
        Everything is stored on this device only. Old app data is kept untouched alongside it.
      </p>
    </Sheet>
  );
}
