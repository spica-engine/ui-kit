/**
 * Tiny date helpers for DatePicker. Supported format tokens: YYYY, MM, DD, HH, mm, ss
 * (the subset the panel uses). Everything else in a format string is kept as is.
 */

export const DATE_FORMAT = "YYYY-MM-DD";
export const DATE_TIME_FORMAT = "YYYY-MM-DD HH:mm:ss";

const TOKEN = /YYYY|MM|DD|HH|mm|ss/g;

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

export function formatDate(date: Date, format: string): string {
  return format.replace(TOKEN, (token) => {
    switch (token) {
      case "YYYY":
        return pad(date.getFullYear(), 4);
      case "MM":
        return pad(date.getMonth() + 1);
      case "DD":
        return pad(date.getDate());
      case "HH":
        return pad(date.getHours());
      case "mm":
        return pad(date.getMinutes());
      default:
        return pad(date.getSeconds());
    }
  });
}

/** Parses a string written in `format` as local time. Returns null when it doesn't match. */
export function parseDate(text: string, format: string): Date | null {
  const order: string[] = [];
  const pattern = format.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(TOKEN, (token) => {
    order.push(token);
    return token === "YYYY" ? "(\\d{4})" : "(\\d{1,2})";
  });
  const match = new RegExp(`^${pattern}$`).exec(text.trim());
  if (!match) return null;
  const parts: Record<string, number> = { YYYY: 1970, MM: 1, DD: 1, HH: 0, mm: 0, ss: 0 };
  order.forEach((token, i) => (parts[token] = Number(match[i + 1])));
  const date = new Date(parts.YYYY, parts.MM - 1, parts.DD, parts.HH, parts.mm, parts.ss);
  // Reject overflow such as 2026-02-31, which Date would roll into March.
  if (date.getMonth() !== parts.MM - 1 || date.getDate() !== parts.DD) return null;
  return date;
}

/** A Date from a Date, an ISO string or a string in `format`; null when empty or invalid. */
export function toDate(value: unknown, format: string): Date | null {
  if (value === null || value === undefined || value === "") return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  if (typeof value === "number") {
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }
  if (typeof value !== "string") return null;
  // Picker output is local time; `new Date("2026-01-20")` would read it as UTC midnight.
  for (const candidate of [format, DATE_TIME_FORMAT, DATE_FORMAT]) {
    const parsed = parseDate(value, candidate);
    if (parsed) return parsed;
  }
  const native = new Date(value);
  return isNaN(native.getTime()) ? null : native;
}

export const isSameDay = (a: Date | null, b: Date | null) =>
  !!a &&
  !!b &&
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export const addMonths = (date: Date, months: number) => {
  const next = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(date.getDate(), lastDay));
  return next;
};

export const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/** The 42 days (6 weeks, Sunday first) shown for the month that contains `month`. */
export function monthGrid(month: Date): Date[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = addDays(first, -first.getDay());
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

/** Keeps the calendar day of `day` and the time of day of `time`. */
export const withTime = (day: Date, time: Date | null) =>
  new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    time?.getHours() ?? 0,
    time?.getMinutes() ?? 0,
    time?.getSeconds() ?? 0
  );
