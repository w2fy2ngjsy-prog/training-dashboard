import type { DB } from "../types";
import { toDay } from "./date";
import { migrateV1, readV1FromStorage, V1_KEYS } from "./migrateV1";
import { exportPhotos, importPhotos } from "./photos";
import { getDB, mergeLogs, normalize, setDB } from "./store";

export async function exportBackup(): Promise<string> {
  const db = getDB();
  const photos = await exportPhotos();
  const json = JSON.stringify(
    { app: "training-v2", exportedAt: new Date().toISOString(), data: db, legacy: readV1FromStorage(), photos },
    null, 2,
  );
  const name = `training-backup-${toDay(new Date())}.json`;
  setDB((d) => ({ ...d, meta: { ...d.meta, lastBackupAt: Date.now() } }));

  try {
    const file = new File([json], name, { type: "application/json" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: name });
      return "Backup shared. Choose “Save to Files” to keep it.";
    }
  } catch (e) {
    if ((e as Error)?.name === "AbortError") return "Export cancelled.";
  }
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return "Backup downloaded.";
}

export type ImportPlan =
  | { ok: true; kind: "v2"; summary: string; apply: () => void }
  | { ok: true; kind: "v1"; summary: string; apply: () => void }
  | { ok: false; error: string };

/** Parse a backup file and return what importing it would do; nothing changes until apply(). */
export function planImport(text: string): ImportPlan {
  let obj: Record<string, unknown>;
  try { obj = JSON.parse(text); } catch { return { ok: false, error: "That file isn’t valid JSON." }; }

  if (obj?.app === "training-v2" && obj.data && typeof obj.data === "object") {
    const data = normalize(obj.data as Partial<DB>);
    const photos = obj.photos && typeof obj.photos === "object" ? (obj.photos as Record<string, string>) : null;
    const n = photos ? Object.keys(photos).length : 0;
    return {
      ok: true, kind: "v2",
      summary: `Replace all current data with this backup (${data.logs.length} entries${n ? `, ${n} exercise photo${n === 1 ? "" : "s"}` : ""})?`,
      apply: () => { setDB(data); if (photos) importPhotos(photos).catch(() => {}); },
    };
  }

  if (obj?.app === "training-v1" && obj.keys && typeof obj.keys === "object") {
    const keys = obj.keys as Record<string, string>;
    const raw = Object.fromEntries(V1_KEYS.map((k) => [k, keys[k]]));
    const m = migrateV1(raw);
    return {
      ok: true, kind: "v1",
      summary: `Add ${m.logs.length} entries from the old app? Existing entries are kept.`,
      apply: () => setDB((d) => ({
        ...d,
        logs: mergeLogs(d.logs, m.logs),
        settings: { ...d.settings, weightGoal: d.settings.weightGoal ?? m.weightGoal },
      })),
    };
  }

  return { ok: false, error: "This doesn’t look like a training backup." };
}
