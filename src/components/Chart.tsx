import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";

export interface Pt { x: string; y: number; hi?: boolean }

interface Props {
  data: Pt[];
  kind?: "line" | "bar";
  target?: number;
  /** Lower values drawn higher (e.g. pace). */
  invert?: boolean;
  height?: number;
  fmtY: (v: number) => string;
  fmtX: (x: string) => string;
  /** Bars: hide the value-0 tooltip noise. */
  zeroBase?: boolean;
  /** Place points by date instead of evenly (irregular entries like weigh-ins). */
  timeScale?: boolean;
  /** Draw the data as faint dots only; the overlay carries the line. */
  pointsOnly?: boolean;
  /** Second series drawn as the main line (e.g. weekly average). */
  overlay?: Pt[];
}

const dayMs = (x: string) => new Date(x + "T12:00").getTime();

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(320);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

const PAD = { l: 2, r: 40, t: 14, b: 22 };

/** Round up to 1/2/2.5/5 × 10^k so gridlines read cleanly. */
export function niceCeil(v: number): number {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const f = v / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
}

/** Quiet SVG chart: 3 gridlines, end labels, optional dashed target, tap to inspect. */
export function Chart({ data, kind = "line", target, invert, height = 150, fmtY, fmtX, zeroBase, timeScale, pointsOnly, overlay }: Props) {
  const [ref, W] = useWidth();
  const [sel, setSel] = useState<number | null>(null);
  useEffect(() => setSel(null), [data]);

  const n = data.length;
  const iw = Math.max(10, W - PAD.l - PAD.r), ih = height - PAD.t - PAD.b;
  const vals = data.map((d) => d.y).concat(target != null ? [target] : [], overlay?.map((o) => o.y) ?? []);
  let lo = kind === "bar" || zeroBase ? 0 : Math.min(...vals);
  let hi = Math.max(...vals);
  if (kind === "line") {
    const span = hi - lo || Math.max(1, Math.abs(hi) * 0.1);
    if (!zeroBase) lo -= span * 0.12;
    hi += span * 0.12;
  }
  if (hi === lo) hi = lo + 1;
  if (lo === 0) hi = niceCeil(hi);

  const t0 = timeScale && n ? dayMs(data[0].x) : 0;
  const t1 = timeScale && n ? dayMs(data[n - 1].x) : 1;
  const TX = (x: string) => PAD.l + (t1 === t0 ? iw / 2 : ((dayMs(x) - t0) / (t1 - t0)) * iw);
  const X = (i: number) =>
    kind === "bar" ? PAD.l + (i + 0.5) * (iw / n)
    : timeScale ? TX(data[i].x)
    : PAD.l + (n === 1 ? iw / 2 : (i / (n - 1)) * iw);
  const Y = (v: number) => {
    const t = (v - lo) / (hi - lo);
    return PAD.t + (invert ? t : 1 - t) * ih;
  };
  const grid = [lo, (lo + hi) / 2, hi];

  const onPointer = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    let best = 0, dist = Infinity;
    for (let i = 0; i < n; i++) { const d = Math.abs(X(i) - px); if (d < dist) { dist = d; best = i; } }
    setSel(best);
  };

  const barW = Math.max(2, Math.min(28, (iw / n) * 0.66));
  const path = data.map((d, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(d.y).toFixed(1)}`).join("");
  const overlayPath = overlay?.map((o, i) => `${i ? "L" : "M"}${TX(o.x).toFixed(1)},${Y(o.y).toFixed(1)}`).join("");
  const s = sel != null ? data[sel] : null;
  const tipLeft = sel != null ? Math.min(Math.max(X(sel), 60), W - 60) : 0;

  return (
    <div ref={ref} className="chart">
      {s && (
        <div className="chart-tip num" style={{ left: tipLeft }}>
          <strong>{fmtY(s.y)}</strong> <span>{fmtX(s.x)}</span>
        </div>
      )}
      <svg width={W} height={height} onPointerDown={onPointer} onPointerMove={(e) => e.buttons && onPointer(e)} role="img">
        {grid.map((g, i) => (
          <g key={i}>
            <line x1={PAD.l} x2={PAD.l + iw} y1={Y(g)} y2={Y(g)} stroke="var(--hairline)" strokeWidth={1} />
            <text x={W - 2} y={Y(g) + 4} textAnchor="end" className="chart-label">{fmtY(g)}</text>
          </g>
        ))}
        {target != null && (
          <line x1={PAD.l} x2={PAD.l + iw} y1={Y(target)} y2={Y(target)} stroke="var(--text-2)" strokeWidth={1.25} strokeDasharray="5 4" />
        )}
        {kind === "bar"
          ? data.map((d, i) => (
              <rect key={i} x={X(i) - barW / 2} y={Y(Math.max(0, d.y))} width={barW} height={Math.max(d.y > 0 ? 2 : 0, Y(0) - Y(d.y))}
                rx={Math.min(4, barW / 3)} fill="var(--accent)" opacity={sel == null || sel === i ? 1 : 0.45} />
            ))
          : (
            <>
              {!pointsOnly && <path d={path} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />}
              {pointsOnly && data.map((d, i) => <circle key={`p${i}`} cx={X(i)} cy={Y(d.y)} r={2.5} fill="var(--text-2)" opacity={0.7} />)}
              {overlayPath && <path d={overlayPath} fill="none" stroke="var(--accent)" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />}
              {data.map((d, i) =>
                !pointsOnly && (d.hi || n <= 24) ? (
                  <circle key={i} cx={X(i)} cy={Y(d.y)} r={d.hi ? 4.5 : 2.5}
                    fill={d.hi ? "var(--bg)" : "var(--accent)"} stroke="var(--accent)" strokeWidth={d.hi ? 2 : 0} />
                ) : null,
              )}
            </>
          )}
        {s && sel != null && (
          <>
            <line x1={X(sel)} x2={X(sel)} y1={PAD.t - 6} y2={PAD.t + ih} stroke="var(--text-3)" strokeWidth={1} />
            {kind === "line" && <circle cx={X(sel)} cy={Y(s.y)} r={5} fill="var(--text)" />}
          </>
        )}
        {n > 0 && (
          <>
            <text x={kind === "bar" ? X(0) - barW / 2 : PAD.l} y={height - 4} className="chart-label">{fmtX(data[0].x)}</text>
            {n > 1 && <text x={kind === "bar" ? X(n - 1) + barW / 2 : PAD.l + iw} y={height - 4} textAnchor="end" className="chart-label">{fmtX(data[n - 1].x)}</text>}
          </>
        )}
      </svg>
    </div>
  );
}

export interface StackSeries { key: string; label: string; color: string }

/** Stacked monthly bars with a legend. */
export function StackedBars({ rows, series, fmtX, height = 160 }: {
  rows: { x: string; values: Record<string, number> }[]; series: StackSeries[]; fmtX: (x: string) => string; height?: number;
}) {
  const [ref, W] = useWidth();
  const [sel, setSel] = useState<number | null>(null);
  const n = rows.length;
  const iw = Math.max(10, W - PAD.l - PAD.r), ih = height - PAD.t - PAD.b;
  const totals = rows.map((r) => series.reduce((a, s) => a + (r.values[s.key] ?? 0), 0));
  const hi = niceCeil(Math.max(1, ...totals));
  const X = (i: number) => PAD.l + (i + 0.5) * (iw / n);
  const H = (v: number) => (v / hi) * ih;
  const barW = Math.max(3, Math.min(28, (iw / n) * 0.66));
  const s = sel != null ? rows[sel] : null;

  return (
    <div>
      <div ref={ref} className="chart">
        {s && sel != null && (
          <div className="chart-tip num" style={{ left: Math.min(Math.max(X(sel), 90), W - 90) }}>
            <span>{fmtX(s.x)}</span>{" "}
            {series.map((se) => <span key={se.key}> · {s.values[se.key] ?? 0} {se.label.toLowerCase()}</span>)}
          </div>
        )}
        <svg width={W} height={height} role="img"
          onPointerDown={(e) => {
            const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
            setSel(Math.max(0, Math.min(n - 1, Math.floor((px - PAD.l) / (iw / n)))));
          }}>
          {[0, hi / 2, hi].map((g, i) => (
            <g key={i}>
              <line x1={PAD.l} x2={PAD.l + iw} y1={PAD.t + ih - H(g)} y2={PAD.t + ih - H(g)} stroke="var(--hairline)" />
              <text x={W - 2} y={PAD.t + ih - H(g) + 4} textAnchor="end" className="chart-label">{Math.round(g)}</text>
            </g>
          ))}
          {rows.map((r, i) => {
            let y = PAD.t + ih;
            return (
              <g key={r.x} opacity={sel == null || sel === i ? 1 : 0.45}>
                {series.map((se) => {
                  const h = H(r.values[se.key] ?? 0);
                  y -= h;
                  return h > 0 ? <rect key={se.key} x={X(i) - barW / 2} y={y} width={barW} height={Math.max(0, h - 1)} fill={se.color} /> : null;
                })}
              </g>
            );
          })}
          {n > 0 && <text x={X(0) - barW / 2} y={height - 4} className="chart-label">{fmtX(rows[0].x)}</text>}
          {n > 1 && <text x={X(n - 1) + barW / 2} y={height - 4} textAnchor="end" className="chart-label">{fmtX(rows[n - 1].x)}</text>}
        </svg>
      </div>
      <div className="legend">
        {series.map((se) => <span key={se.key}><i style={{ background: se.color }} />{se.label}</span>)}
      </div>
    </div>
  );
}
