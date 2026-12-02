/** Minimal trend line: values in order, optional dashed target line. */
export function Sparkline({ values, target }: { values: number[]; target?: number }) {
  if (values.length < 2) return null;
  const W = 300, H = 72, pad = 6;
  const all = target != null ? [...values, target] : values;
  const lo = Math.min(...all), hi = Math.max(...all);
  const span = hi - lo || 1;
  const x = (i: number) => pad + (i / (values.length - 1)) * (W - pad * 2);
  const y = (v: number) => pad + (1 - (v - lo) / span) * (H - pad * 2);
  const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <svg className="spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
      {target != null && (
        <line x1={0} x2={W} y1={y(target)} y2={y(target)} stroke="var(--text-3)" strokeWidth={1} strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
      )}
      <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
