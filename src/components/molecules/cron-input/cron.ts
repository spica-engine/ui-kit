/**
 * A small 5-field cron parser (minute hour day-of-month month day-of-week) with
 * `*`, numbers, ranges `a-b`, lists `a,b`, steps `*\/n` and `a-b/n`, and month / weekday names.
 * Day-of-month and day-of-week follow Vixie cron: when both are restricted, either may match.
 */

type FieldSpec = { min: number; max: number; names?: string[] };

const SPECS: FieldSpec[] = [
  { min: 0, max: 59 },
  { min: 0, max: 23 },
  { min: 1, max: 31 },
  { min: 1, max: 12, names: ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"] },
  { min: 0, max: 7, names: ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] },
];

const FIELD_NAMES = ["minute", "hour", "day of month", "month", "day of week"];

const MACROS: Record<string, string> = {
  "@yearly": "0 0 1 1 *",
  "@annually": "0 0 1 1 *",
  "@monthly": "0 0 1 * *",
  "@weekly": "0 0 * * 0",
  "@daily": "0 0 * * *",
  "@midnight": "0 0 * * *",
  "@hourly": "0 * * * *",
};

export type ParsedCron = {
  minutes: Set<number>;
  hours: Set<number>;
  days: Set<number>;
  months: Set<number>;
  weekdays: Set<number>;
  dayRestricted: boolean;
  weekdayRestricted: boolean;
  fields: string[];
};

export class CronError extends Error {}

const toNumber = (token: string, spec: FieldSpec, field: number) => {
  const upper = token.toUpperCase();
  const named = spec.names?.indexOf(upper) ?? -1;
  if (named >= 0) return named + (field === 3 ? 1 : 0);
  if (!/^\d+$/.test(token)) throw new CronError(`“${token}” is not valid in the ${FIELD_NAMES[field]} field`);
  const n = Number(token);
  if (n < spec.min || n > spec.max)
    throw new CronError(`${FIELD_NAMES[field]} must be between ${spec.min} and ${spec.max}`);
  return n;
};

const parseField = (text: string, field: number): Set<number> => {
  const spec = SPECS[field];
  const out = new Set<number>();
  for (const part of text.split(",")) {
    if (!part) throw new CronError(`Empty value in the ${FIELD_NAMES[field]} field`);
    const [range, stepText] = part.split("/");
    const step = stepText === undefined ? 1 : Number(stepText);
    if (!Number.isInteger(step) || step < 1)
      throw new CronError(`Step “${stepText}” in the ${FIELD_NAMES[field]} field must be a positive number`);
    let lo: number;
    let hi: number;
    if (range === "*") {
      lo = spec.min;
      hi = spec.max;
    } else if (range.includes("-")) {
      const [a, b] = range.split("-");
      lo = toNumber(a, spec, field);
      hi = toNumber(b, spec, field);
      if (lo > hi) throw new CronError(`Range ${range} in the ${FIELD_NAMES[field]} field is reversed`);
    } else {
      lo = toNumber(range, spec, field);
      hi = stepText === undefined ? lo : spec.max;
    }
    for (let v = lo; v <= hi; v += step) out.add(field === 4 && v === 7 ? 0 : v);
  }
  return out;
};

export const parseCron = (expression: string): ParsedCron => {
  const trimmed = expression.trim();
  const expanded = MACROS[trimmed.toLowerCase()] ?? trimmed;
  const fields = expanded.split(/\s+/).filter(Boolean);
  if (fields.length !== 5)
    throw new CronError(`Expected 5 fields (minute hour day month weekday), got ${fields.length}`);
  return {
    minutes: parseField(fields[0], 0),
    hours: parseField(fields[1], 1),
    days: parseField(fields[2], 2),
    months: parseField(fields[3], 3),
    weekdays: parseField(fields[4], 4),
    dayRestricted: fields[2] !== "*",
    weekdayRestricted: fields[4] !== "*",
    fields,
  };
};

const dayMatches = (c: ParsedCron, d: Date) => {
  const dom = c.days.has(d.getDate());
  const dow = c.weekdays.has(d.getDay());
  if (c.dayRestricted && c.weekdayRestricted) return dom || dow;
  if (c.dayRestricted) return dom;
  if (c.weekdayRestricted) return dow;
  return true;
};

/** The next `count` run times after `from` (local time). Stops after ~5 years without a match. */
export const nextRuns = (c: ParsedCron, count = 3, from = new Date()): Date[] => {
  const runs: Date[] = [];
  const d = new Date(from.getTime());
  d.setSeconds(0, 0);
  d.setMinutes(d.getMinutes() + 1);
  const limit = from.getTime() + 5 * 366 * 86_400_000;
  while (runs.length < count && d.getTime() < limit) {
    if (!c.months.has(d.getMonth() + 1)) {
      d.setMonth(d.getMonth() + 1, 1);
      d.setHours(0, 0, 0, 0);
      continue;
    }
    if (!dayMatches(c, d)) {
      d.setDate(d.getDate() + 1);
      d.setHours(0, 0, 0, 0);
      continue;
    }
    if (!c.hours.has(d.getHours())) {
      d.setHours(d.getHours() + 1, 0, 0, 0);
      continue;
    }
    if (!c.minutes.has(d.getMinutes())) {
      d.setMinutes(d.getMinutes() + 1, 0, 0);
      continue;
    }
    runs.push(new Date(d.getTime()));
    d.setMinutes(d.getMinutes() + 1, 0, 0);
  }
  return runs;
};

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const pad = (n: number) => String(n).padStart(2, "0");
const list = (items: string[]) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};
const stepOf = (field: string) => {
  const m = /^\*\/(\d+)$/.exec(field);
  return m ? Number(m[1]) : null;
};

/** A plain-English description, e.g. "Every 5 minutes" or "At 09:30 on Monday to Friday". */
export const describeCron = (c: ParsedCron): string => {
  const [mi, ho, dom, mo, dow] = c.fields;
  let time: string;
  const minuteStep = stepOf(mi);
  const hourStep = stepOf(ho);

  if (mi === "*" && ho === "*") time = "Every minute";
  else if (minuteStep && ho === "*") time = `Every ${minuteStep} minutes`;
  else if (c.minutes.size === 1 && ho === "*") {
    const m = [...c.minutes][0];
    time = m === 0 ? "Every hour" : `Every hour at minute ${m}`;
  } else if (c.minutes.size === 1 && hourStep) {
    time = `Every ${hourStep} hours at minute ${[...c.minutes][0]}`;
  } else if (c.minutes.size === 1 && c.hours.size <= 4) {
    const m = [...c.minutes][0];
    time = `At ${list([...c.hours].sort((a, b) => a - b).map((h) => `${pad(h)}:${pad(m)}`))}`;
  } else {
    const minutes = mi === "*" ? "every minute" : minuteStep ? `every ${minuteStep} minutes` : `minute ${list([...c.minutes].map(String))}`;
    const hours = ho === "*" ? "" : hourStep ? ` every ${hourStep} hours` : ` past hour ${list([...c.hours].map(String))}`;
    time = `At ${minutes}${hours}`;
  }

  const parts = [time];
  if (c.weekdayRestricted) {
    const days = [...c.weekdays].sort((a, b) => a - b);
    const weekdays = days.length === 5 && [1, 2, 3, 4, 5].every((d) => days.includes(d));
    parts.push(weekdays ? "on Monday to Friday" : `on ${list(days.map((d) => WEEKDAYS[d]))}`);
  }
  if (c.dayRestricted) {
    const days = [...c.days].sort((a, b) => a - b);
    parts.push(
      `${c.weekdayRestricted ? "or " : ""}on the ${list(days.map(ordinal))} day of the month`
    );
  }
  if (mo !== "*") parts.push(`in ${list([...c.months].sort((a, b) => a - b).map((m) => MONTHS[m - 1]))}`);
  void dom;
  void dow;
  return parts.join(" ");
};
