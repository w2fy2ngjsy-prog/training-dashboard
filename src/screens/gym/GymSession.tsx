import { Check, ChevronDown, Minus, Plus, Timer, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { STROKE } from "../../components/icons";
import { GYM_PLANS, LIFT_TARGETS } from "../../data/gymPlans";
import { play, soundOn, unlockAudio } from "../../lib/sound";
import { fmtDayFull } from "../../lib/date";
import { fmtDuration, fmtKg } from "../../lib/format";
import { planTitle, setsFor } from "../../lib/gym";
import { bestBefore, isPR, parseNum, previousSets } from "../../lib/logs";
import { setDB, useDB } from "../../lib/store";
import { draftStore, gymOpenStore, toast, type DraftSet, type GymDraft } from "../../lib/ui";
import type { GymSet } from "../../types";
import { AddExerciseSheet } from "./AddExerciseSheet";
import { FinishSheet } from "./FinishSheet";

const REST_STEPS = [0, 60, 90, 120, 180];
const fmtRest = (s: number) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "Off");

const update = (fn: (d: GymDraft) => GymDraft) => draftStore.set((d) => (d ? fn(d) : d));
const updEx = (ei: number, fn: (sets: DraftSet[]) => DraftSet[]) =>
  update((d) => ({ ...d, exercises: d.exercises.map((e, i) => (i === ei ? { ...e, sets: fn(e.sets) } : e)) }));

/** Draft set → saved set (only if it has reps). */
export const toSet = (s: DraftSet, ph?: GymSet): GymSet | null => {
  const reps = parseInt(s.reps) || ph?.reps || 0;
  if (!reps) return null;
  return { kg: parseNum(s.kg) ?? ph?.kg ?? 0, reps };
};

function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

export function GymSession({ draft }: { draft: GymDraft }) {
  const logs = useDB((d) => d.logs);
  const restSec = useDB((d) => d.settings.restSec ?? 90);
  const [rest, setRest] = useState<{ endsAt: number; total: number; over?: boolean } | null>(null);
  const [flash, setFlash] = useState(0);
  const [adding, setAdding] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const now = useNow(true);

  // Previous sets + best-ever per exercise (excluding this session when editing).
  const history = useMemo(() => {
    const out: Record<string, { prev: GymSet[]; best: ReturnType<typeof bestBefore>; has: boolean }> = {};
    for (const e of draft.exercises) {
      const prev = previousSets(logs, e.name, draft.id);
      const best = bestBefore(logs, e.name, draft.id);
      out[e.name] = { prev, best, has: best.best > 0 || best.bodyweightReps > 0 };
    }
    return out;
  }, [logs, draft.exercises, draft.id]);

  const placeholder = (name: string, si: number): GymSet | undefined => {
    const prev = history[name]?.prev ?? [];
    return prev[si] ?? prev.at(-1);
  };

  // Done sets always hold explicit values (toggleDone fills them in).
  const doneSets = draft.exercises.flatMap((e) => e.sets.filter((s) => s.done).map((s) => toSet(s)).filter(Boolean) as GymSet[]);
  const vol = doneSets.reduce((a, s) => a + s.kg * s.reps, 0);
  const elapsed = draft.editing ? draft.durationSec ?? 0 : Math.max(0, Math.round((now - draft.startedAt) / 1000));

  // Rest timer: own fast clock so the 3-2-1 ticks and the end land on time.
  const [restNow, setRestNow] = useState(Date.now());
  const running = !!rest && !rest.over;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setRestNow(Date.now()), 200);
    return () => clearInterval(t);
  }, [running]);
  const restLeft = rest && !rest.over ? Math.max(0, Math.ceil((rest.endsAt - restNow) / 1000)) : 0;
  const lastTick = useRef(0);
  useEffect(() => {
    if (!rest || rest.over) return;
    if (restLeft >= 1 && restLeft <= 3 && lastTick.current !== restLeft && rest.total > 5) {
      if (soundOn("rest")) play("tick");
    }
    lastTick.current = restLeft;
    if (restLeft === 0) {
      if (soundOn("rest")) play("restOver");
      if (soundOn("flash")) setFlash((f) => f + 1);
      const over = { ...rest, over: true };
      setRest(over);
      // Keep the green "Rest over" bar up briefly, unless a new rest has started.
      setTimeout(() => setRest((r) => (r === over ? null : r)), 4000);
    }
  }, [rest, restLeft]);

  const toggleDone = (ei: number, si: number) => {
    const ex = draft.exercises[ei];
    const s = ex.sets[si];
    if (s.done) return updEx(ei, (sets) => sets.map((x, i) => (i === si ? { ...x, done: false } : x)));
    const ph = placeholder(ex.name, si) ?? (si > 0 ? toSet(ex.sets[si - 1]) ?? undefined : undefined);
    unlockAudio();
    const filled = toSet(s, ph);
    if (!filled) return toast("Enter reps first");
    updEx(ei, (sets) => sets.map((x, i) => (i === si ? { kg: String(filled.kg), reps: String(filled.reps), done: true } : x)));
    if (restSec && !draft.editing) { lastTick.current = 0; setRestNow(Date.now()); setRest({ endsAt: Date.now() + restSec * 1000, total: restSec }); }
  };

  const cycleRest = () => {
    const next = REST_STEPS[(REST_STEPS.indexOf(restSec) + 1) % REST_STEPS.length];
    setDB((d) => ({ ...d, settings: { ...d.settings, restSec: next } }));
    toast(next ? `Rest timer ${fmtRest(next)}` : "Rest timer off");
  };

  const minimize = () => gymOpenStore.set(false);

  const discard = () => {
    const msg = draft.editing ? "Discard your changes to this workout?" : "Discard this workout? Nothing will be saved.";
    if (!window.confirm(msg)) return;
    draftStore.set(null);
    gymOpenStore.set(false);
  };

  const removeExercise = (ei: number) => {
    if (draft.exercises[ei].sets.some((s) => s.done) && !window.confirm(`Remove ${draft.exercises[ei].name}?`)) return;
    update((d) => ({ ...d, exercises: d.exercises.filter((_, i) => i !== ei) }));
  };

  const planEx = (name: string) => (draft.plan ? GYM_PLANS[draft.plan]?.exercises.find((e) => e.name === name) : undefined);

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Workout">
      <header className="session-head">
        <div className="session-head-inner">
          <button className="icon-btn" onClick={minimize} aria-label="Minimise workout"><ChevronDown size={22} strokeWidth={STROKE} /></button>
          <div className="row-main">
            <div className="row-title">{draft.plan ? planTitle(draft.plan) : "Workout"}{draft.editing && " · editing"}</div>
            <div className="row-sub">{draft.editing ? fmtDayFull(draft.date) : (draft.plan && GYM_PLANS[draft.plan]?.muscles) || "In progress"}</div>
          </div>
          {!draft.editing && (
            <button className="btn btn-secondary btn-sm" onClick={cycleRest} aria-label="Rest timer length" style={{ gap: 6, padding: "0 12px" }}>
              <Timer size={16} strokeWidth={STROKE} /><span className="num">{fmtRest(restSec)}</span>
            </button>
          )}
          <button className="btn btn-primary btn-sm" onClick={() => setFinishing(true)}>{draft.editing ? "Save" : "Finish"}</button>
        </div>
      </header>

      <div className="session-body">
        <div className="session-stats">
          <div className="stat"><div className="v num">{fmtDuration(elapsed)}</div><div className="l">Duration</div></div>
          <div className="stat"><div className="v num">{fmtKg(vol)}<small>{vol >= 1000 ? "" : "kg"}</small></div><div className="l">Volume</div></div>
          <div className="stat"><div className="v num">{doneSets.length}</div><div className="l">Sets</div></div>
        </div>

        {draft.exercises.map((ex, ei) => {
          const pe = planEx(ex.name);
          const targets = LIFT_TARGETS[ex.name];
          const h = history[ex.name];
          return (
            <section className="exercise" key={`${ex.name}-${ei}`}>
              <div className="exercise-head">
                <div className="row-main">
                  <div className="exercise-name">{ex.name}</div>
                  {pe && <div className="exercise-meta">{pe.sets}{pe.weight && ` · ${pe.weight}`}{pe.note && ` · ${pe.note}`}</div>}
                  {targets && <div className="exercise-meta num">Targets {targets.map((t) => t.kg).join(" · ")} kg</div>}
                </div>
                <button className="icon-btn" style={{ width: 32, height: 32, background: "transparent" }} onClick={() => removeExercise(ei)} aria-label={`Remove ${ex.name}`}>
                  <X size={18} strokeWidth={STROKE} />
                </button>
              </div>

              <div className="set-grid set-head"><span style={{ textAlign: "center" }}>SET</span><span>PREVIOUS</span><span>KG</span><span>REPS</span><span><Check size={14} strokeWidth={STROKE} /></span></div>
              {ex.sets.map((s, si) => {
                const ph = placeholder(ex.name, si);
                const saved = s.done ? toSet(s, ph) : null;
                const pr = saved && h ? isPR(saved, h.best, h.has) : false;
                return (
                  <div className={`set-grid set-row${s.done ? " done" : ""}`} key={si}>
                    <span className="set-no num" style={pr ? { color: "var(--accent)", fontSize: 12 } : undefined}>{pr ? "PR" : si + 1}</span>
                    <button
                      className="set-prev num"
                      onClick={() => ph && updEx(ei, (sets) => sets.map((x, i) => (i === si ? { ...x, kg: String(ph.kg), reps: String(ph.reps) } : x)))}
                      aria-label="Copy previous"
                    >
                      {ph ? `${ph.kg} × ${ph.reps}` : "—"}
                    </button>
                    <input className="set-input num" inputMode="decimal" aria-label="Kilograms" placeholder={ph ? String(ph.kg) : ""} value={s.kg}
                      onChange={(e) => updEx(ei, (sets) => sets.map((x, i) => (i === si ? { ...x, kg: e.target.value.replace(/[^\d.,]/g, "") } : x)))} />
                    <input className="set-input num" inputMode="numeric" aria-label="Reps" placeholder={ph ? String(ph.reps) : ""} value={s.reps}
                      onChange={(e) => updEx(ei, (sets) => sets.map((x, i) => (i === si ? { ...x, reps: e.target.value.replace(/\D/g, "") } : x)))} />
                    <button className="set-check" onClick={() => toggleDone(ei, si)} aria-label={s.done ? "Mark not done" : "Mark done"} aria-pressed={s.done}>
                      <Check size={18} strokeWidth={2.6} />
                    </button>
                  </div>
                );
              })}
              <div className="exercise-foot">
                <button onClick={() => updEx(ei, (sets) => [...sets, { kg: "", reps: "", done: false }])}><Plus size={16} strokeWidth={STROKE} /> Add set</button>
                {ex.sets.length > 1 && (
                  <button className="ghost" onClick={() => updEx(ei, (sets) => sets.slice(0, -1))} aria-label="Remove last set"><Minus size={16} strokeWidth={STROKE} /></button>
                )}
              </div>
            </section>
          );
        })}

        <button className="btn btn-secondary btn-block" onClick={() => setAdding(true)}><Plus size={18} strokeWidth={STROKE} /> Add exercise</button>
        <button className="btn btn-block btn-danger-text" style={{ marginTop: 8 }} onClick={discard}>{draft.editing ? "Discard changes" : "Discard workout"}</button>
      </div>

      {flash > 0 && <div key={flash} className="rest-flash" aria-hidden onAnimationEnd={() => setFlash(0)} />}
      {rest && (
        <div className={`rest-bar${rest.over ? " over" : ""}`} role={rest.over ? "status" : undefined}>
          <div className="rest-track" style={{ width: rest.over ? "100%" : `${(1 - restLeft / rest.total) * 100}%` }} />
          <div className="rest-inner">
            {rest.over ? (
              <>
                <div style={{ flex: 1 }}><div className="row-sub" style={{ marginTop: 0 }}>Rest over</div><div className="rest-time">Next set</div></div>
                <button className="btn btn-primary btn-sm" onClick={() => setRest(null)}>OK</button>
              </>
            ) : (
              <>
                <div><div className="row-sub" style={{ marginTop: 0 }}>Rest</div><div className="rest-time num">{fmtRest(restLeft)}</div></div>
                <div style={{ flex: 1 }} />
                <button className="btn btn-secondary btn-sm num" onClick={() => setRest((r) => r && { ...r, endsAt: r.endsAt - 15000 })}>−15</button>
                <button className="btn btn-secondary btn-sm num" onClick={() => setRest((r) => r && { endsAt: r.endsAt + 15000, total: r.total + 15 })}>+15</button>
                <button className="btn btn-primary btn-sm" onClick={() => setRest(null)}>Skip</button>
              </>
            )}
          </div>
        </div>
      )}

      {adding && (
        <AddExerciseSheet
          exclude={draft.exercises.map((e) => e.name)}
          onClose={() => setAdding(false)}
          onPick={(name) => {
            update((d) => ({ ...d, exercises: [...d.exercises, { name, sets: setsFor(logs, name) }] }));
            setAdding(false);
          }}
        />
      )}
      {finishing && <FinishSheet draft={draft} elapsed={elapsed} onClose={() => setFinishing(false)} />}
    </div>
  );
}
