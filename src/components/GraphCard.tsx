import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { STROKE } from "./icons";

export interface StartNow {
  start: string; startLabel: string;
  now: string; nowLabel: string;
  change: string; pct?: string;
  /** true = improvement, false = worse, undefined = neutral */
  good?: boolean;
}

/** Build START → NOW from a series. */
export function startNow(
  pts: { x: string; y: number }[], fmt: (v: number) => string, fmtX: (x: string) => string,
  opts: { lowerIsBetter?: boolean; fmtDelta?: (d: number) => string; nowLabel?: string } = {},
): StartNow | null {
  if (pts.length < 2) return null;
  const a = pts[0], b = pts.at(-1)!;
  const d = b.y - a.y;
  const sign = d > 0 ? "+" : d < 0 ? "−" : "±";
  const delta = (opts.fmtDelta ?? fmt)(Math.abs(d));
  const good = d === 0 ? undefined : opts.lowerIsBetter ? d < 0 : d > 0;
  return {
    start: fmt(a.y), startLabel: fmtX(a.x),
    now: fmt(b.y), nowLabel: opts.nowLabel ?? fmtX(b.x),
    change: `${sign}${delta}`,
    pct: a.y ? `${d >= 0 ? "+" : "−"}${Math.abs(Math.round((d / a.y) * 100))}%` : undefined,
    good,
  };
}

export function GraphCard({ title, sub, summary, children, empty, emptyText = "Not enough data yet. Log a couple more sessions to see a trend." }: {
  title: string; sub?: string; summary?: StartNow | null; children?: ReactNode; empty?: boolean; emptyText?: string;
}) {
  return (
    <section className="card graph-card">
      <div className="graph-title">{title}</div>
      {sub && <div className="row-sub" style={{ marginTop: 0 }}>{sub}</div>}
      {empty ? (
        <p className="graph-empty">{emptyText}</p>
      ) : (
        <>
          {summary && (
            <div className="startnow">
              <div className="stat"><div className="v num">{summary.start}</div><div className="l">{summary.startLabel}</div></div>
              <ArrowRight size={16} strokeWidth={STROKE} color="var(--text-3)" style={{ marginTop: 6 }} />
              <div className="stat"><div className="v num">{summary.now}</div><div className="l">{summary.nowLabel}</div></div>
              <div className={`stat delta${summary.good === true ? " good" : ""}`} style={{ marginLeft: "auto", textAlign: "right" }}>
                <div className="v num">{summary.change}</div>
                <div className="l num">{summary.pct ?? "Change"}</div>
              </div>
            </div>
          )}
          {children}
        </>
      )}
    </section>
  );
}
