export type TypeTimeParts = { hours: number; minutes: number; seconds: number };
export type TypeDayPeriod = "AM" | "PM";

const pad = (n: number) => String(n).padStart(2, "0");

/** Reads "HH:mm" or "HH:mm:ss" (24-hour). Returns null for anything else. */
export const parseTime = (text: string | null | undefined): TypeTimeParts | null => {
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec((text ?? "").trim());
  if (!match) return null;
  const [hours, minutes, seconds] = [Number(match[1]), Number(match[2]), Number(match[3] ?? 0)];
  if (hours > 23 || minutes > 59 || seconds > 59) return null;
  return { hours, minutes, seconds };
};

/** "HH:mm", or "HH:mm:ss" with `withSeconds`. */
export const formatTime = (t: TypeTimeParts, withSeconds = false) =>
  `${pad(t.hours)}:${pad(t.minutes)}${withSeconds ? `:${pad(t.seconds)}` : ""}`;

export const toSeconds = (t: TypeTimeParts) => t.hours * 3600 + t.minutes * 60 + t.seconds;

export const fromSeconds = (total: number): TypeTimeParts => ({
  hours: Math.floor(total / 3600) % 24,
  minutes: Math.floor(total / 60) % 60,
  seconds: total % 60,
});

/** Keeps `t` within [min, max] (either may be missing). */
export const clampTime = (
  t: TypeTimeParts,
  min?: TypeTimeParts | null,
  max?: TypeTimeParts | null
) => {
  const s = toSeconds(t);
  if (min && s < toSeconds(min)) return min;
  if (max && s > toSeconds(max)) return max;
  return t;
};

/** 0–23 → 1–12 with AM/PM. */
export const to12Hour = (hours: number): { hour: number; period: TypeDayPeriod } => ({
  hour: hours % 12 === 0 ? 12 : hours % 12,
  period: hours < 12 ? "AM" : "PM",
});

/** 1–12 with AM/PM → 0–23. */
export const from12Hour = (hour: number, period: TypeDayPeriod) =>
  (hour % 12) + (period === "PM" ? 12 : 0);

/**
 * Next value of a segment for ArrowUp (+1) / ArrowDown (−1), snapping to multiples of `step`
 * and wrapping within [min, max].
 */
export const stepSegment = (
  value: number | null,
  direction: 1 | -1,
  min: number,
  max: number,
  step = 1
) => {
  if (value === null) return direction > 0 ? min : max - ((max - min) % step);
  const offset = value - min;
  let next: number;
  if (direction > 0) next = (Math.floor(offset / step) + 1) * step;
  else next = offset % step === 0 ? offset - step : Math.floor(offset / step) * step;
  const span = max - min + 1;
  if (next >= span) next = 0;
  if (next < 0) next = Math.floor((span - 1) / step) * step;
  return min + next;
};

/**
 * Applies a typed digit to a segment buffer. Returns the new buffer, its numeric value (null
 * while it cannot be valid yet, e.g. "0" for a 1–12 hour) and whether focus should move on.
 */
export const typeDigit = (buffer: string, digit: string, min: number, max: number) => {
  let text = buffer + digit;
  if (Number(text) > max || text.length > 2) text = digit;
  const n = Number(text);
  const done = text.length >= 2 || n * 10 > max;
  return { buffer: done ? "" : text, value: n >= min && n <= max ? n : null, done };
};
