import { Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RoutineItem } from "../data/routines";
import { beep } from "../lib/beep";
import { STROKE } from "./icons";

interface Step { item: RoutineItem; side?: "Left" | "Right"; last: boolean }

const expand = (items: RoutineItem[]): Step[] =>
  items.flatMap((item): Step[] =>
    item.sides
      ? [{ item, side: "Left" as const, last: false }, { item, side: "Right" as const, last: true }]
      : [{ item, last: true }],
  );

const fmt = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/**
 * Runs a list of timed holds back-to-back. Per-side items run Left then Right.
 * Calls onComplete with every item id when the last hold finishes, or onEnd with
 * the ids completed so far if the user stops early.
 */
export function RoutinePlayer({ items, onComplete, onEnd }: {
  items: RoutineItem[];
  onComplete: (doneIds: string[]) => void;
  onEnd: (doneIds: string[]) => void;
}) {
  const steps = useMemo(() => expand(items), [items]);
  const [i, setI] = useState(0);
  const [running, setRunning] = useState(true);
  const [remaining, setRemaining] = useState(steps[0].item.sec * 1000);
  const endsAt = useRef(Date.now() + remaining);
  const done = useRef(new Set<string>());
  const step = steps[i];

  const goTo = useCallback((n: number, keepRunning = true) => {
    const ms = steps[n].item.sec * 1000;
    setI(n);
    setRemaining(ms);
    endsAt.current = Date.now() + ms;
    setRunning(keepRunning);
  }, [steps]);

  // Timer loop
  useEffect(() => {
    if (!running) return;
    endsAt.current = Date.now() + remaining;
    const t = setInterval(() => {
      const left = endsAt.current - Date.now();
      if (left > 0) { setRemaining(left); return; }
      clearInterval(t);
      if (step.last) done.current.add(step.item.id);
      if (i + 1 >= steps.length) {
        beep(1046, 400);
        onComplete(items.map((x) => x.id));
      } else {
        beep();
        goTo(i + 1);
      }
    }, 200);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, i]);

  // Keep the screen on while the routine runs (where supported).
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    navigator.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});
    return () => { lock?.release().catch(() => {}); };
  }, []);

  const skip = () => {
    if (step.last) done.current.add(step.item.id);
    if (i + 1 >= steps.length) onComplete([...done.current]);
    else goTo(i + 1, running);
  };

  const pct = 100 - (remaining / (step.item.sec * 1000)) * 100;

  return (
    <div className="player">
      <div className="player-step">{i + 1} of {steps.length}</div>
      <div className="player-name">{step.item.name}</div>
      <p className="player-cue">{step.item.cue}</p>
      {step.side && <span className="player-side">{step.side} side</span>}
      <div className="player-time num">{fmt(remaining)}</div>
      <div className="progress" style={{ maxWidth: 280, margin: "0 auto" }}>
        <div style={{ width: `${pct}%`, transition: "width 200ms linear" }} />
      </div>
      <div className="player-controls">
        <button className="icon-btn" onClick={() => goTo(Math.max(0, i - 1), running)} aria-label="Previous" disabled={i === 0}>
          <SkipBack size={22} strokeWidth={STROKE} />
        </button>
        <button className="player-play" onClick={() => setRunning((r) => !r)} aria-label={running ? "Pause" : "Resume"}>
          {running ? <Pause size={30} strokeWidth={STROKE} /> : <Play size={30} strokeWidth={STROKE} />}
        </button>
        <button className="icon-btn" onClick={skip} aria-label="Next">
          <SkipForward size={22} strokeWidth={STROKE} />
        </button>
      </div>
      <button className="btn btn-text" style={{ marginTop: 16 }} onClick={() => onEnd([...done.current])}>
        End early
      </button>
    </div>
  );
}
