import { FC, useId, useMemo } from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import { CronError, describeCron, nextRuns, parseCron } from "./cron";
import styles from "./CronInput.module.scss";

export type TypeCronPreset = { label: string; value: string };

export const DEFAULT_CRON_PRESETS: TypeCronPreset[] = [
  { label: "Every 5 min", value: "*/5 * * * *" },
  { label: "Hourly", value: "0 * * * *" },
  { label: "Daily 00:00", value: "0 0 * * *" },
  { label: "Weekdays 09:00", value: "0 9 * * 1-5" },
  { label: "Mondays", value: "0 0 * * 1" },
];

export type TypeCronInput = {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  /** How many upcoming runs to list (0 hides them). */
  previewCount?: number;
  presets?: TypeCronPreset[];
  /** Time zone note shown with the run times, e.g. "UTC" or "Europe/Istanbul". */
  timeZoneLabel?: string;
  /** Reference time for "next runs" (tests). */
  now?: Date;
  disabled?: boolean;
  className?: string;
};

const formatRun = (d: Date) =>
  d.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

/** A cron expression with a plain-language preview, validation and the next run times. */
const CronInput: FC<TypeCronInput> = ({
  value,
  onChange,
  label = "Schedule",
  previewCount = 3,
  presets = DEFAULT_CRON_PRESETS,
  timeZoneLabel,
  now,
  disabled = false,
  className,
}) => {
  const id = useId();
  const result = useMemo(() => {
    if (!value.trim()) return { error: null, description: null, runs: [] as Date[] };
    try {
      const parsed = parseCron(value);
      const runs = previewCount > 0 ? nextRuns(parsed, previewCount, now) : [];
      return {
        error: runs.length === 0 && previewCount > 0 ? "This schedule never runs." : null,
        description: describeCron(parsed),
        runs,
      };
    } catch (e) {
      return {
        error: e instanceof CronError ? e.message : "Invalid cron expression.",
        description: null,
        runs: [] as Date[],
      };
    }
  }, [value, previewCount, now]);

  const describedBy = cx(`${id}-help`, result.error ? `${id}-error` : `${id}-summary`);

  return (
    <div className={cx(styles.cron, className)}>
      <label htmlFor={`${id}-input`} className={styles.label}>
        {label}
      </label>
      <div className={cx(styles.box, result.error && styles.invalid)} data-input-box="">
        <Icon name="clockOutline" size={14} className={styles.lead} />
        <input
          id={`${id}-input`}
          className={styles.input}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="*/5 * * * *"
          spellCheck={false}
          autoComplete="off"
          disabled={disabled}
          aria-invalid={result.error ? true : undefined}
          aria-describedby={describedBy}
        />
      </div>
      <div id={`${id}-help`} className={styles.fields} aria-hidden="true">
        <span>minute</span>
        <span>hour</span>
        <span>day</span>
        <span>month</span>
        <span>weekday</span>
      </div>
      {presets.length > 0 && (
        <div className={styles.presets} role="group" aria-label="Common schedules">
          {presets.map((p) => (
            <button
              key={p.value}
              type="button"
              className={cx(styles.preset, value.trim() === p.value && styles.active)}
              aria-pressed={value.trim() === p.value}
              onClick={() => onChange(p.value)}
              disabled={disabled}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}
      {result.error ? (
        <div id={`${id}-error`} className={styles.error} role="alert">
          <Icon name="alertCircle" size={14} />
          <span>{result.error}</span>
        </div>
      ) : (
        result.description && (
          <div id={`${id}-summary`} className={styles.summary} aria-live="polite">
            <div className={styles.description}>{result.description}</div>
            {result.runs.length > 0 && (
              <ul className={styles.runs} aria-label="Next runs">
                {result.runs.map((r) => (
                  <li key={r.getTime()}>
                    <time dateTime={r.toISOString()}>{formatRun(r)}</time>
                  </li>
                ))}
                {timeZoneLabel && <li className={styles.tz}>{timeZoneLabel}</li>}
              </ul>
            )}
          </div>
        )
      )}
    </div>
  );
};

export default CronInput;
