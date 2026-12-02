import { Plus } from "lucide-react";
import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { STROKE } from "./icons";

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}{hint && <span className="field-hint">{hint}</span>}</span>
      {children}
    </label>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className="input" autoComplete="off" {...props} />;
}

export function NumInput({ value, onChange, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  value: string; onChange: (v: string) => void;
}) {
  return (
    <input
      className="input num"
      inputMode="decimal"
      autoComplete="off"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))}
      {...rest}
    />
  );
}

export function TextArea({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <textarea className="input textarea" rows={3} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />;
}

export function Segmented<T extends string>({ value, options, onChange }: {
  value: T | undefined; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div className="seg" role="radiogroup">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** 0–10 style scale as a slider with a big readout. `warnAt` turns the value red. */
export function ScaleInput({ label, value, onChange, min = 0, max = 10, warnAt, lowLabel, highLabel }: {
  label: string; value: number; onChange: (v: number) => void; min?: number; max?: number;
  warnAt?: number; lowLabel?: string; highLabel?: string;
}) {
  const warn = warnAt != null && value >= warnAt;
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="field">
      <div className="field-label scale-head">
        <span>{label}</span>
        <span className={`scale-value num${warn ? " warn" : ""}`}>{value}</span>
      </div>
      <input
        type="range" className={`slider${warn ? " warn" : ""}`} min={min} max={max} step={1} value={value}
        style={{ ["--pct" as string]: `${pct}%` }}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {(lowLabel || highLabel) && <div className="scale-ends"><span>{lowLabel}</span><span>{highLabel}</span></div>}
    </div>
  );
}

export function Toggle({ label, sub, checked, onChange }: { label: string; sub?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" className="toggle-row" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}>
      <span className="row-main">
        <span className="row-title" style={{ display: "block" }}>{label}</span>
        {sub && <span className="row-sub" style={{ display: "block" }}>{sub}</span>}
      </span>
      <span className="switch" aria-hidden><span /></span>
    </button>
  );
}

/** Pick one of a user-managed list (boards, spots) with a one-field quick add. */
export function ChoiceWithAdd({ value, options, onChange, onAdd, noun }: {
  value: string | undefined; options: string[]; onChange: (v: string | undefined) => void;
  onAdd: (v: string) => void; noun: string;
}) {
  const [adding, setAdding] = useState(options.length === 0);
  const [text, setText] = useState("");
  const add = () => {
    const v = text.trim();
    if (!v) return;
    if (!options.includes(v)) onAdd(v);
    onChange(v);
    setText("");
    setAdding(false);
  };
  return (
    <div>
      {options.length > 0 && (
        <div className="choice-wrap">
          {options.map((o) => (
            <button key={o} type="button" className="chip" aria-pressed={value === o} onClick={() => onChange(value === o ? undefined : o)}>
              {o}
            </button>
          ))}
          {!adding && (
            <button type="button" className="chip chip-add" onClick={() => setAdding(true)} aria-label={`Add ${noun}`}>
              <Plus size={16} strokeWidth={STROKE} /> Add
            </button>
          )}
        </div>
      )}
      {adding && (
        <div className="add-inline">
          <input
            className="input" placeholder={`New ${noun}`} value={text} autoComplete="off"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
          />
          <button type="button" className="btn btn-secondary btn-sm" onClick={add} disabled={!text.trim()}>Save</button>
        </div>
      )}
    </div>
  );
}

/** h : mm : ss entry with numeric keypads. */
export function DurationInput({ h, m, s, onChange }: {
  h: string; m: string; s: string; onChange: (v: { h: string; m: string; s: string }) => void;
}) {
  const clean = (v: string) => v.replace(/\D/g, "").slice(0, 2);
  return (
    <div className="duration">
      <input className="input num" inputMode="numeric" placeholder="h" value={h} aria-label="Hours" onChange={(e) => onChange({ h: clean(e.target.value), m, s })} />
      <span>:</span>
      <input className="input num" inputMode="numeric" placeholder="mm" value={m} aria-label="Minutes" onChange={(e) => onChange({ h, m: clean(e.target.value), s })} />
      <span>:</span>
      <input className="input num" inputMode="numeric" placeholder="ss" value={s} aria-label="Seconds" onChange={(e) => onChange({ h, m, s: clean(e.target.value) })} />
    </div>
  );
}

export function DeleteButton({ onDelete, label = "Delete entry" }: { onDelete: () => void; label?: string }) {
  return (
    <button type="button" className="btn btn-block btn-danger-text" onClick={() => { if (window.confirm(`${label}? This can’t be undone.`)) onDelete(); }}>
      {label}
    </button>
  );
}
