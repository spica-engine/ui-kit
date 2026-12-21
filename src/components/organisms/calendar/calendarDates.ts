/** Date math for the month view. All functions work on local calendar days and never mutate. */

export type TypeWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);

export const endOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0);

export const addDays = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Adds months, keeping the day but clamping it to the target month (31 Jan + 1 → 28/29 Feb). */
export const addMonths = (d: Date, n: number) => {
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const day = Math.min(d.getDate(), endOfMonth(target).getDate());
  return new Date(target.getFullYear(), target.getMonth(), day);
};

export const isSameDay = (a: Date | null | undefined, b: Date | null | undefined) =>
  !!a &&
  !!b &&
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export const isSameMonth = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

/** Negative when `a` is an earlier day than `b`, 0 on the same day. */
export const compareDays = (a: Date, b: Date) => startOfDay(a).getTime() - startOfDay(b).getTime();

export const startOfWeek = (d: Date, weekStartsOn: TypeWeekday = 0) =>
  addDays(d, -((d.getDay() - weekStartsOn + 7) % 7));

export const endOfWeek = (d: Date, weekStartsOn: TypeWeekday = 0) =>
  addDays(startOfWeek(d, weekStartsOn), 6);

/** Six full weeks (42 days) starting on the week that holds the 1st, so every month has the same height. */
export const monthGrid = (month: Date, weekStartsOn: TypeWeekday = 0): Date[][] => {
  const first = startOfWeek(startOfMonth(month), weekStartsOn);
  return Array.from({ length: 6 }, (_, w) =>
    Array.from({ length: 7 }, (_, i) => addDays(first, w * 7 + i))
  );
};

/** Inclusive day range check; either bound may be missing. */
export const isWithin = (d: Date, start?: Date | null, end?: Date | null) =>
  (!start || compareDays(d, start) >= 0) && (!end || compareDays(d, end) <= 0);

export const clampDay = (d: Date, min?: Date | null, max?: Date | null) => {
  if (min && compareDays(d, min) < 0) return startOfDay(min);
  if (max && compareDays(d, max) > 0) return startOfDay(max);
  return d;
};

/** "2026-03-14" (local), for keys and data attributes. */
export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Weekday indexes in display order, e.g. [1,2,3,4,5,6,0] when the week starts on Monday. */
export const weekdayOrder = (weekStartsOn: TypeWeekday = 0) =>
  Array.from({ length: 7 }, (_, i) => ((weekStartsOn + i) % 7) as TypeWeekday);

/** A date that falls on `weekday` (2024-01-07 was a Sunday), for formatting weekday names. */
export const sampleWeekday = (weekday: number) => new Date(2024, 0, 7 + weekday);
