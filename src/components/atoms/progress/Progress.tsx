import { FC, ReactNode } from "react";
import { cx } from "@utils/cx";
import styles from "./Progress.module.scss";

export type TypeProgress = {
  /** 0–`max`. Leave undefined for an indeterminate bar (unknown duration). */
  value?: number;
  max?: number;
  /** Accessible name; also shown above the bar when `showLabel` is set. */
  label: string;
  showLabel?: boolean;
  /** Show "42%" on the right. */
  showValue?: boolean;
  tone?: "accent" | "success" | "warning" | "danger";
  size?: "sm" | "md";
  /** Extra text on the right instead of the percentage (e.g. "3 of 8 files"). */
  valueText?: ReactNode;
  className?: string;
};

/** A linear progress bar (role="progressbar"). */
const Progress: FC<TypeProgress> = ({
  value,
  max = 100,
  label,
  showLabel = false,
  showValue = false,
  tone = "accent",
  size = "md",
  valueText,
  className,
}) => {
  const indeterminate = value === undefined || value === null || Number.isNaN(value);
  const pct = indeterminate ? 0 : Math.min(100, Math.max(0, (value / max) * 100));
  const rounded = Math.round(pct);

  return (
    <div className={cx(styles.progress, styles[tone], styles[size], className)}>
      {(showLabel || showValue || valueText) && (
        <div className={styles.head}>
          {showLabel && <span className={styles.label}>{label}</span>}
          {(showValue || valueText) && !indeterminate && (
            <span className={styles.value}>{valueText ?? `${rounded}%`}</span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={indeterminate ? undefined : value}
        aria-valuetext={
          indeterminate ? undefined : typeof valueText === "string" ? valueText : `${rounded}%`
        }
        aria-busy={indeterminate || undefined}
        className={cx(styles.track, indeterminate && styles.indeterminate)}
      >
        <div className={styles.bar} style={indeterminate ? undefined : { width: `${pct}%` }} />
      </div>
    </div>
  );
};

export default Progress;
