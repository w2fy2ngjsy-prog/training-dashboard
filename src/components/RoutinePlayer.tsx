import { StretchArt } from "./StretchArt";
import { Check, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RoutineItem } from "../data/routines";
import { play, soundOn } from "../lib/sound";
import { STROKE } from "./icons";

interface Step { item: RoutineItem; side?: "Left" | "Right"; set?: number; phase?: string; sec: number; last: boolean }

/** Each item → sets × sides (× phases) steps. `last` marks the step that completes the item. */
const expand = (items: RoutineItem[]): Step[] =>
  items.flatMap((item): Step[] => {
    const sets = item.reps ? 1 : item.sets ?? 1;
    const sides: (Step["side"])[] = item.sides && !item.reps ? ["Left", "Right"] : [undefined];
    const phases = item.phases ?? [{ label: undefined, sec: item.sec }];
    const order: [number, Step["side"]][] = item.sidesBlocked
      ? sides.flatMap((side) => Array.from({ length: sets }, (_, i): [number, Step["side"]] => [i + 1, side]))
      : Array.from({ length: sets }, (_, i) => sides.map((side): [number, Step["side"]] => [i + 1, side])).flat();
    const out: Step[] = [];
    for (const [set, side] of order) for (const ph of phases) {
      out.push({ item, side, set: sets > 1 ? set : undefined, phase: ph.label, sec: ph.sec, last: false });
    }
    out[out.length - 1].last = true;
    return out;
  });

const fmt = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/**
 * Runs a list of holds back-to-back. Timed items count down and auto-advance;
 * rep items wait for "Done". Calls onComplete with every item id at the end,
 * or onEnd with the ids completed so far if the user stops early.
 */
export function RoutinePlayer({ items, onComplete, onEnd }: {
  items: RoutineItem[];
  onComplete: (doneIds: string[]) => void;
  onEnd: (doneIds: string[]) => void;
}) {
  const steps = useMemo(() => expand(items), [items]);
  const [i, setI] = useState(0);
  const [running, setRunning] = useState(true);
  const [remaining, setRemaining] = useState(steps[0].sec * 1000);
  const endsAt = useRef(Date.now() + remaining);
  const done = useRef(new Set<string>());
  const lastTick = useRef("");
  const step = steps[i];
  const isReps = !!step.item.reps;

  const goTo = useCallback((n: number, keepRunning = true) => {
    const ms = steps[n].sec * 1000;
    setI(n);
    lastTick.current = "";
    setRemaining(ms);
    endsAt.current = Date.now() + ms;
    setRunning(keepRunning);
  }, [steps]);

  /** `timed`: the hold's countdown ran out (vs a tap on Done / Next). */
  const advance = useCallback((timed: boolean) => {
    if (step.last) done.current.add(step.item.id);
    if (i + 1 >= steps.length) {
      if (soundOn("stretch")) play("complete");
      onComplete([...done.current]);
    } else {
      if (timed && soundOn("stretch")) play("ding");
      goTo(i + 1);
    }
  }, [step, i, steps.length, goTo, onComplete]);

  useEffect(() => {
    if (!running || isReps) return;
    endsAt.current = Date.now() + remaining;
    const t = setInterval(() => {
      const left = endsAt.current - Date.now();
      // 3-2-1 count-in before the end of holds long enough to need one.
      const sec = Math.ceil(left / 1000);
      if (sec >= 1 && sec <= 3 && step.sec > 5 && lastTick.current !== `${i}:${sec}`) {
        lastTick.current = `${i}:${sec}`;
        if (soundOn("stretch")) play("tick");
      }
      if (left > 0) { setRemaining(left); return; }
      clearInterval(t);
      advance(true);
    }, 200);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, i]);

  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    navigator.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});
    return () => { lock?.release().catch(() => {}); };
  }, []);

  const pct = isReps ? 0 : 100 - (remaining / (step.sec * 1000)) * 100;
  const tags = [step.side && `${step.side} side`, step.set && `${step.item.phases ? "Round" : "Set"} ${step.set} of ${step.item.sets}`].filter(Boolean).join(" · ");

  return (
    <div className="player">
      <div className="player-step">{i + 1} of {steps.length}</div>
      <div className="player-name">{step.item.name}</div>
      <p className="player-cue">{step.item.cue}</p>
      {step.phase && <div className="player-phase">{step.phase}</div>}
      {tags && <span className="player-side">{tags}</span>}
      <StretchArt id={step.item.id} name={step.item.name} size="large" />
      <div className="player-time num">{isReps ? step.item.reps : fmt(remaining)}</div>
      <div className="progress" style={{ maxWidth: 280, margin: "0 auto", visibility: isReps ? "hidden" : "visible" }}>
        <div style={{ width: `${pct}%`, transition: "width 200ms linear" }} />
      </div>
      <div className="player-controls">
        <button className="icon-btn" onClick={() => goTo(Math.max(0, i - 1), running)} aria-label="Previous" disabled={i === 0}>
          <SkipBack size={22} strokeWidth={STROKE} />
        </button>
        {isReps ? (
          <button className="player-play" onClick={() => advance(false)} aria-label="Done">
            <Check size={32} strokeWidth={2.6} />
          </button>
        ) : (
          <button className="player-play" onClick={() => setRunning((r) => !r)} aria-label={running ? "Pause" : "Resume"}>
            {running ? <Pause size={30} strokeWidth={STROKE} /> : <Play size={30} strokeWidth={STROKE} />}
          </button>
        )}
        <button className="icon-btn" onClick={() => advance(false)} aria-label="Next">
          <SkipForward size={22} strokeWidth={STROKE} />
        </button>
      </div>
      <button className="btn btn-text" style={{ marginTop: 16 }} onClick={() => onEnd([...done.current])}>
        End early
      </button>
    </div>
  );
}
