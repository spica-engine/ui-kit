import { FC, memo, useCallback } from "react";
import { cx } from "@utils/cx";
import styles from "./DateRangePicker.module.scss";

export type TypeDateRange = { begin: string; end: string };

export type TypeDateRangePreset = {
  key: string;
  label: string;
  /** Length of the range ending now, in ms. */
  span: number;
};

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export const DEFAULT_RANGE_PRESETS: TypeDateRangePreset[] = [
  { key: "1h", label: "Last 1h", span: HOUR },
  { key: "24h", label: "Last 24h", span: DAY },
  { key: "7d", label: "Last 7d", span: 7 * DAY },
  { key: "30d", label: "Last 30d", span: 30 * DAY },
];

export type TypeDateRangePicker = {
  /** Active preset key, or "custom" after editing a date by hand. */
  preset: string;
  range: TypeDateRange;
  onChange: (preset: string, range: TypeDateRange) => void;
  presets?: TypeDateRangePreset[];
  /** Accessible name of the group. */
  label?: string;
  className?: string;
};

const pad = (value: number) => String(value).padStart(2, "0");

// datetime-local inputs use local wall-clock time: ISO → local on the way in, back on the way out.
const toLocalInput = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
};

const fromLocalInput = (value: string): string | null => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

/** Preset ranges ("Last 24h"…) plus editable start/end date-times. */
const DateRangePicker: FC<TypeDateRangePicker> = ({
  preset,
  range,
  onChange,
  presets = DEFAULT_RANGE_PRESETS,
  label = "Time range",
  className,
}) => {
  const choosePreset = useCallback(
    (item: TypeDateRangePreset) => {
      const end = new Date();
      const begin = new Date(end.getTime() - item.span);
      onChange(item.key, { begin: begin.toISOString(), end: end.toISOString() });
    },
    [onChange]
  );

  const editEdge = useCallback(
    (edge: "begin" | "end", value: string) => {
      const iso = fromLocalInput(value);
      if (iso) onChange("custom", { ...range, [edge]: iso });
    },
    [onChange, range]
  );

  return (
    <div role="group" aria-label={label} className={cx(styles.picker, className)}>
      <div className={styles.presets}>
        {presets.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={preset === item.key}
            className={cx(styles.preset, preset === item.key && styles.active)}
            onClick={() => choosePreset(item)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className={styles.custom}>
        <input
          type="datetime-local"
          className={styles.input}
          value={toLocalInput(range.begin)}
          max={toLocalInput(range.end)}
          onChange={(e) => editEdge("begin", e.target.value)}
          aria-label="Range start"
        />
        <span className={styles.separator} aria-hidden="true">
          –
        </span>
        <input
          type="datetime-local"
          className={styles.input}
          value={toLocalInput(range.end)}
          min={toLocalInput(range.begin)}
          onChange={(e) => editEdge("end", e.target.value)}
          aria-label="Range end"
        />
      </div>
    </div>
  );
};

export default memo(DateRangePicker);
