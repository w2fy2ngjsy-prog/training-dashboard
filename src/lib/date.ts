// All dates are LOCAL calendar days as "YYYY-MM-DD". Never use toISOString() for a day.

const pad = (n: number) => String(n).padStart(2, "0");

export const toDay = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const today = (): string => toDay(new Date());

/** Parse "YYYY-MM-DD" as local noon (safe across DST). */
export const parseDay = (s: string): Date => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
};

export const addDays = (s: string, n: number): string => {
  const d = parseDay(s);
  d.setDate(d.getDate() + n);
  return toDay(d);
};

/** Whole days from a to b (b - a). */
export const daysBetween = (a: string, b: string): number =>
  Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 86_400_000);

/** 0 = Monday … 6 = Sunday */
export const weekday = (s: string): number => (parseDay(s).getDay() + 6) % 7;

export const weekStart = (s: string): string => addDays(s, -weekday(s));

export const isValidDay = (s: unknown): s is string =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

const fmt = (s: string, o: Intl.DateTimeFormatOptions) =>
  parseDay(s).toLocaleDateString("en-GB", o);

export const fmtDayShort = (s: string) => fmt(s, { day: "numeric", month: "short" });
export const fmtDayLong = (s: string) => fmt(s, { weekday: "long", day: "numeric", month: "long" });
export const fmtDayFull = (s: string) => fmt(s, { day: "numeric", month: "short", year: "numeric" });
export const fmtMonth = (s: string) => fmt(s, { month: "long", year: "numeric" });

/** "Today", "Yesterday", weekday within the last week, else "12 Nov". */
export const fmtRelative = (s: string): string => {
  const diff = daysBetween(s, today());
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff > 1 && diff < 7) return fmt(s, { weekday: "long" });
  return parseDay(s).getFullYear() === new Date().getFullYear() ? fmtDayShort(s) : fmtDayFull(s);
};

export const WEEKDAYS_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
