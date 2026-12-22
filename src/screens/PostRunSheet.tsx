import { useMemo, useState } from "react";
import { RoutinePlayer } from "../components/RoutinePlayer";
import { Sheet } from "../components/Sheet";
import { StretchArt } from "../components/StretchArt";
import { postRunItems, routineMinutes } from "../data/routines";
import { today } from "../lib/date";
import { newId, saveLog } from "../lib/logs";
import { setDB } from "../lib/store";
import { closeSheet, openSheet, toast } from "../lib/ui";
import { unlockAudio } from "../lib/sound";

export function logPostRun(itemsDone: string[], complete: boolean) {
  const now = Date.now();
  saveLog({ id: newId(), type: "mobility", routine: "postrun", date: today(), createdAt: now, updatedAt: now, itemsDone, complete });
  setDB((d) => ({ ...d, meta: { ...d.meta, eveningStretch: undefined } }));
}

export function PostRunSheet({ long, evening }: { long: boolean; evening?: boolean }) {
  const items = useMemo(() => postRunItems(long), [long]);
  const [playing, setPlaying] = useState(!!evening);
  const title = evening ? "Evening stretches" : "Post-run stretches";

  const finish = (done: string[], complete: boolean) => {
    if (done.length) {
      logPostRun(done, complete);
      toast(complete ? "Stretches done" : "Stretches saved");
    }
    closeSheet();
  };

  const tonight = () => {
    setDB((d) => ({ ...d, meta: { ...d.meta, eveningStretch: { date: today(), long } } }));
    toast("Pinned to Today for tonight");
    closeSheet();
  };

  return (
    <Sheet
      title={`${title} · ~${routineMinutes(items)} min`}
      onClose={closeSheet}
      footer={!playing && (
        <>
          <button className="btn btn-primary btn-block" onClick={() => { unlockAudio(); setPlaying(true); }}>Start now</button>
          {!evening && <button className="btn btn-secondary btn-block" onClick={tonight}>Tonight</button>}
          <button className="btn btn-text btn-block" onClick={closeSheet}>Skip</button>
        </>
      )}
    >
      {playing ? (
        <RoutinePlayer items={items} onComplete={(ids) => finish(ids, true)} onEnd={(ids) => finish(ids, false)} />
      ) : (
        <div className="list">
          {items.map((it, n) => (
            <div className="row plain" key={it.id}>
              <span className="set-no num" style={{ width: 20 }}>{n + 1}</span>
              <button className="illus-btn" onClick={() => openSheet({ kind: "stretch", id: it.id, back: { kind: "postrun", long, evening } })} aria-label={`How to: ${it.name}`}>
                <StretchArt id={it.id} name={it.name} />
              </button>
              <div className="row-main">
                <div className="row-title">{it.name}</div>
                <div className="row-sub">{it.cue}</div>
              </div>
              <div className="row-trail num" style={{ fontSize: 13, whiteSpace: "nowrap" }}>
                {it.sec >= 60 ? `${it.sec / 60} min` : `${it.sec} s`}{it.sides && "/side"}
              </div>
            </div>
          ))}
        </div>
      )}
    </Sheet>
  );
}
