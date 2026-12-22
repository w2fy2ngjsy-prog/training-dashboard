import { Camera, RotateCcw } from "lucide-react";
import { useRef, useState } from "react";
import { STROKE } from "../components/icons";
import { Sheet } from "../components/Sheet";
import { StretchArt } from "../components/StretchArt";
import { DAILY, HOW_TO, LEGS_UP, POST_RUN, PREHAB, SPLITS, type RoutineItem } from "../data/routines";
import { ART } from "../illustrations";
import { removePhoto, setPhoto, usePhoto } from "../lib/photos";
import { toast } from "../lib/ui";

const GROUPS: [string, RoutineItem[]][] = [["Post-run", [...POST_RUN, LEGS_UP]], ["Daily", DAILY], ["Prehab", PREHAB], ["Splits", SPLITS]];
export const ALL_ITEMS: Record<string, RoutineItem> = Object.fromEntries(GROUPS.flatMap(([, l]) => l.map((i) => [i.id, i])));

/** Big drawing (or own photo), cue, how-to steps and the common mistake for one exercise. */
export function StretchSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const item = ALL_ITEMS[id];
  const key = ART[id];
  const photo = usePhoto(key);
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  if (!item) return null;
  const how = HOW_TO[id];
  // Same drawing (and photo) is shared by the same movement in other routines.
  const shared = GROUPS.filter(([, l]) => l.some((i) => i.id !== id && ART[i.id] === key)).map(([g]) => g);

  const pick = async (f: File | undefined) => {
    if (file.current) file.current.value = "";
    if (!f || !key) return;
    setBusy(true);
    try { await setPhoto(key, f); toast("Photo saved on this phone"); }
    catch { toast("Couldn’t save that photo"); }
    finally { setBusy(false); }
  };

  return (
    <Sheet title={item.name} onClose={onClose}>
      <StretchArt id={id} name={item.name} size="large" />
      <p className="stretch-cue">{item.cue}</p>
      {how && (
        <>
          <h3 className="eyebrow" style={{ margin: "16px 4px 8px" }}>How to</h3>
          <ol className="howto">{how.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          <div className="mistake"><span>Common mistake</span>{how.mistake}</div>
        </>
      )}
      <input ref={file} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
      <div style={{ display: "grid", gap: 8, marginTop: 20 }}>
        <button className="btn btn-secondary btn-block" disabled={busy} onClick={() => file.current?.click()}>
          <Camera size={18} strokeWidth={STROKE} /> {photo ? "Change my photo" : "Use my own photo"}
        </button>
        {photo && (
          <button className="btn btn-text btn-block" onClick={async () => { if (key) { await removePhoto(key); toast("Back to the drawing"); } }}>
            <RotateCcw size={16} strokeWidth={STROKE} /> Use the drawing again
          </button>
        )}
      </div>
      <p className="row-sub" style={{ margin: "10px 4px 0" }}>
        Photos stay on this phone and are included in Export backup.{shared.length ? ` Same picture in ${shared.join(" and ")}.` : ""}
      </p>
    </Sheet>
  );
}
