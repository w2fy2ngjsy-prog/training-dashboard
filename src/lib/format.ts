export const fmtDuration = (sec: number): string => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.round(sec % 60);
  const p = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${p(m)}:${p(s)}` : `${m}:${p(s)}`;
};

/** Seconds per km → "5:41". */
export const fmtPace = (secPerKm: number): string => {
  const m = Math.floor(secPerKm / 60);
  const s = Math.round(secPerKm % 60);
  return s === 60 ? `${m + 1}:00` : `${m}:${String(s).padStart(2, "0")}`;
};

export const fmtMinutes = (min: number): string => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
};

export const fmtKm = (km: number): string => (km >= 100 ? km.toFixed(0) : km.toFixed(km % 1 === 0 ? 0 : 1));

export const fmtKg = (kg: number): string =>
  kg >= 1000 ? `${(kg / 1000).toFixed(1)}t` : `${Math.round(kg)}`;

/** Centimetres, one decimal only when needed; negative shown with a real minus. */
export const fmtCm = (cm: number): string => `${cm < 0 ? "−" : ""}${Math.abs(cm) % 1 ? Math.abs(cm).toFixed(1) : Math.abs(cm)}`;
