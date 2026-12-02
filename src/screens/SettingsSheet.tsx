import { ChevronRight, Download, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Sheet } from "../components/Sheet";
import { STROKE, TypeIcon } from "../components/icons";
import { exportBackup, planImport } from "../lib/backup";
import { useDB } from "../lib/store";

type Msg = { kind: "ok" | "err" | "info"; text: string } | null;

export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const meta = useDB((d) => d.meta);
  const logs = useDB((d) => d.logs);
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<Msg>(null);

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
