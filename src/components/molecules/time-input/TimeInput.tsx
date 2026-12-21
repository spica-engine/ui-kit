import {
  ChangeEvent,
  FC,
  FocusEvent,
  KeyboardEvent,
  ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import InputRow from "@atoms/inputs/normal/shared/InputRow";
import {
  clampTime,
  formatTime,
  from12Hour,
  parseTime,
  stepSegment,
  to12Hour,
  typeDigit,
  TypeDayPeriod,
} from "./timeMath";
import styles from "./TimeInput.module.scss";

export type TypeTimeInput = {
  /** "HH:mm" or "HH:mm:ss" (24-hour), or null when empty. */
  value: string | null;
  /** Called with a complete "HH:mm" / "HH:mm:ss" value, or null once a segment is cleared. */
  onChange: (value: string | null) => void;
  /** Accessible name of the group; shown as the field label unless `hideLabel`. */
  label: string;
  hideLabel?: boolean;
  /** 24 (default) or 12 with an AM/PM segment. */
  hourCycle?: 12 | 24;
  /** Show a seconds segment and emit "HH:mm:ss". */
  withSeconds?: boolean;
  /** Earliest allowed time ("HH:mm[:ss]"); earlier values are clamped when focus leaves. */
  min?: string;
  /** Latest allowed time ("HH:mm[:ss]"). */
  max?: string;
  /** Minutes moved by ArrowUp/Down on the minutes segment. Defaults to 1. */
  step?: number;
  /** Show a clear button while a value is set. Defaults to true. */
  clearable?: boolean;
  /** Names of the segments (for translation). */
  segmentLabels?: Partial<Record<SegmentKey, string>>;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  description?: ReactNode;
  error?: ReactNode;
  className?: string;
};

type SegmentKey = "hours" | "minutes" | "seconds" | "period";

type Segments = {
  hours: number | null;
  minutes: number | null;
  seconds: number | null;
  period: TypeDayPeriod | null;
};

const EMPTY: Segments = { hours: null, minutes: null, seconds: null, period: null };

const DEFAULT_LABELS: Record<SegmentKey, string> = {
  hours: "Hours",
  minutes: "Minutes",
  seconds: "Seconds",
  period: "AM/PM",
};

const toSegments = (value: string | null, is12: boolean): Segments => {
  const t = parseTime(value);
  if (!t) return EMPTY;
  if (!is12) return { hours: t.hours, minutes: t.minutes, seconds: t.seconds, period: null };
  const { hour, period } = to12Hour(t.hours);
  return { hours: hour, minutes: t.minutes, seconds: t.seconds, period };
};

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * A time field made of spinbutton segments (hours, minutes, optional seconds and AM/PM).
 * Type digits to fill a segment (focus moves on by itself), ArrowUp/Down change the focused
 * segment, ArrowLeft/Right move between segments, Backspace clears one.
 */
const TimeInput: FC<TypeTimeInput> = ({
  value,
  onChange,
  label,
  hideLabel = false,
  hourCycle = 24,
  withSeconds = false,
  min,
  max,
  step = 1,
  clearable = true,
  segmentLabels,
  disabled = false,
  readOnly = false,
  invalid = false,
  description,
  error,
  className,
}) => {
  const id = useId();
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;
  const is12 = hourCycle === 12;
  const names = { ...DEFAULT_LABELS, ...segmentLabels };
  const interactive = !disabled && !readOnly;

  const [segments, setSegments] = useState<Segments>(() => toSegments(value, is12));
  const lastEmitted = useRef<string | null>(value);
  const buffer = useRef<{ key: SegmentKey | null; text: string }>({ key: null, text: "" });
  const refs = useRef<Partial<Record<SegmentKey, HTMLInputElement | null>>>({});

  // Follow outside changes (not the echo of our own onChange).
  useEffect(() => {
    if (value !== lastEmitted.current) {
      lastEmitted.current = value;
      setSegments(toSegments(value, is12));
    }
  }, [value, is12]);

  const order: SegmentKey[] = [
    "hours",
    "minutes",
    ...(withSeconds ? ["seconds" as const] : []),
    ...(is12 ? ["period" as const] : []),
  ];

  const ranges: Record<Exclude<SegmentKey, "period">, [number, number]> = {
    hours: is12 ? [1, 12] : [0, 23],
    minutes: [0, 59],
    seconds: [0, 59],
  };

  const toValue = (s: Segments) => {
    if (s.hours === null || s.minutes === null || (withSeconds && s.seconds === null)) return null;
    if (is12 && s.period === null) return null;
    const hours = is12 ? from12Hour(s.hours, s.period as TypeDayPeriod) : s.hours;
    return formatTime({ hours, minutes: s.minutes, seconds: s.seconds ?? 0 }, withSeconds);
  };

  const update = (next: Segments) => {
    setSegments(next);
    const v = toValue(next);
    if (v !== lastEmitted.current) {
      lastEmitted.current = v;
      onChange(v);
    }
  };

  const focusSegment = (key: SegmentKey | undefined) => {
    if (!key) return;
    refs.current[key]?.focus();
    refs.current[key]?.select();
  };

  const move = (key: SegmentKey, offset: number) =>
    focusSegment(order[order.indexOf(key) + offset]);

  const setSegment = (key: SegmentKey, v: number | TypeDayPeriod | null) => {
    const next = { ...segments, [key]: v };
    // A 12-hour time needs a period; assume AM until one is chosen.
    if (is12 && key === "hours" && v !== null && next.period === null) next.period = "AM";
    update(next);
  };

  const handleChar = (key: SegmentKey, ch: string) => {
    if (key === "period") {
      if (/^a$/i.test(ch)) setSegment("period", "AM");
      else if (/^p$/i.test(ch)) setSegment("period", "PM");
      return;
    }
    if (/^[:.\s]$/.test(ch)) {
      move(key, 1);
      return;
    }
    if (!/^\d$/.test(ch)) return;
    const [lo, hi] = ranges[key];
    const prev = buffer.current.key === key ? buffer.current.text : "";
    const typed = typeDigit(prev, ch, lo, hi);
    buffer.current = { key, text: typed.buffer };
    if (typed.value !== null) setSegment(key, typed.value);
    if (typed.done) move(key, 1);
  };

  const handleKeyDown = (key: SegmentKey) => (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Tab" || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      // The segments are always laid out left-to-right (times read LTR in RTL scripts too).
      e.preventDefault();
      move(key, e.key === "ArrowLeft" ? -1 : 1);
      return;
    }
    if (!interactive) return;
    const current = segments[key];
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      buffer.current = { key: null, text: "" };
      const direction = e.key === "ArrowUp" ? 1 : -1;
      if (key === "period") setSegment(key, current === "AM" ? "PM" : "AM");
      else {
        const [lo, hi] = ranges[key];
        setSegment(
          key,
          stepSegment(current as number | null, direction, lo, hi, key === "minutes" ? step : 1)
        );
      }
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      if (key === "period") setSegment(key, e.key === "Home" ? "AM" : "PM");
      else setSegment(key, ranges[key][e.key === "Home" ? 0 : 1]);
    } else if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      buffer.current = { key: null, text: "" };
      if (current !== null) setSegment(key, null);
      else if (e.key === "Backspace") move(key, -1);
    } else if (e.key.length === 1) {
      e.preventDefault();
      handleChar(key, e.key);
    }
  };

  // Clamp to min/max once focus leaves the whole field.
  const handleBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    buffer.current = { key: null, text: "" };
    const v = toValue(segments);
    const t = parseTime(v);
    if (!t) return;
    const clamped = formatTime(clampTime(t, parseTime(min), parseTime(max)), withSeconds);
    if (clamped !== v) update(toSegments(clamped, is12));
  };

  const filled = order.some((k) => segments[k] !== null);
  const describedBy =
    [description && descriptionId, error && errorId].filter(Boolean).join(" ") || undefined;
  const isInvalid = invalid || !!error;

  const clear = () => {
    buffer.current = { key: null, text: "" };
    update(EMPTY);
    focusSegment(order[0]);
  };

  return (
    <InputRow
      label={hideLabel ? undefined : label}
      labelId={labelId}
      // Clicking the label focuses the first segment (the group itself is not labelable).
      htmlFor={`${id}-hours`}
      icon="clockOutline"
      filled={filled}
      invalid={isInvalid}
      disabled={disabled}
      description={description}
      descriptionId={descriptionId}
      error={error}
      errorId={errorId}
      className={cx(styles.timeInput, className)}
      onRowClick={(e) => {
        if ((e.target as HTMLElement).closest("input, button")) return;
        focusSegment(order.find((k) => segments[k] === null) ?? order[0]);
      }}
    >
      <div
        role="group"
        aria-labelledby={hideLabel ? undefined : labelId}
        aria-label={hideLabel ? label : undefined}
        aria-describedby={describedBy}
        className={styles.group}
        dir="ltr"
        onBlur={handleBlur}
      >
        {order.map((key, index) => {
          const v = segments[key];
          const isPeriod = key === "period";
          const [lo, hi] = isPeriod ? [0, 1] : ranges[key];
          const text = v === null ? "" : isPeriod ? String(v) : pad(v as number);
          return (
            <span key={key} className={styles.segmentWrap}>
              {index > 0 && (
                <span className={styles.separator} aria-hidden="true">
                  {isPeriod ? " " : ":"}
                </span>
              )}
              <input
                ref={(el) => {
                  refs.current[key] = el;
                }}
                id={`${id}-${key}`}
                type="text"
                role="spinbutton"
                inputMode={isPeriod ? "text" : "numeric"}
                autoComplete="off"
                spellCheck={false}
                className={cx(styles.segment, isPeriod && styles.period)}
                value={text}
                placeholder="--"
                disabled={disabled}
                readOnly={readOnly}
                aria-label={names[key]}
                aria-valuemin={lo}
                aria-valuemax={hi}
                aria-valuenow={
                  v === null ? undefined : isPeriod ? (v === "AM" ? 0 : 1) : (v as number)
                }
                aria-valuetext={v === null ? "Empty" : text}
                aria-invalid={isInvalid || undefined}
                onFocus={(e) => {
                  buffer.current = { key: null, text: "" };
                  e.target.select();
                }}
                onMouseUp={(e) => e.preventDefault()}
                onKeyDown={handleKeyDown(key)}
                // Mobile keyboards and IMEs do not send usable key events: read the typed character.
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  const ch = e.target.value.slice(-1);
                  if (ch) handleChar(key, ch);
                }}
              />
            </span>
          );
        })}
      </div>
      {clearable && filled && interactive && (
        <button
          type="button"
          className={styles.clear}
          aria-label={`Clear ${label}`}
          onClick={clear}
        >
          <Icon name="close" size={12} />
        </button>
      )}
    </InputRow>
  );
};

export default TimeInput;
