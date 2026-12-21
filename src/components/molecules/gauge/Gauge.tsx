import { FC, HTMLAttributes, ReactNode, useId } from "react";
import { cx } from "@utils/cx";
import styles from "./Gauge.module.scss";

export type TypeGaugeTone = "accent" | "success" | "warning" | "danger";

export type TypeGauge = {
  value: number;
  min?: number;
  max?: number;
  /** Visible caption and accessible name of the meter. */
  label: ReactNode;
  /**
   * Values at which the tone turns warning / danger. When `danger` is below `warning`, low
   * values are the bad ones (e.g. remaining quota): the tone changes at or below them.
   * Without thresholds the gauge uses the accent colour.
   */
  thresholds?: { warning: number; danger: number };
  /** Text shown in the middle and used as `aria-valuetext` (default: percentage). */
  formatValue?: (value: number, min: number, max: number) => string;
  /** `semicircle` (default) or a full `ring`. */
  variant?: "semicircle" | "ring";
  /** Width in px. */
  size?: number;
  /** Extra line under the value, e.g. "of 20 GB". */
  caption?: ReactNode;
} & Omit<HTMLAttributes<HTMLDivElement>, "children" | "role">;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const defaultFormat = (value: number, min: number, max: number) =>
  `${Math.round(((value - min) / (max - min || 1)) * 100)}%`;

/** Tone for a value given optional thresholds. */
export const getGaugeTone = (value: number, thresholds?: TypeGauge["thresholds"]): TypeGaugeTone => {
  if (!thresholds) return "accent";
  const { warning, danger } = thresholds;
  if (danger >= warning) {
    if (value >= danger) return "danger";
    if (value >= warning) return "warning";
  } else {
    if (value <= danger) return "danger";
    if (value <= warning) return "warning";
  }
  return "success";
};

const STROKE = 8;
const R = 40;

/** A semicircle or ring meter for a value within a known range (usage, quota, score). */
const Gauge: FC<TypeGauge> = ({
  value,
  min = 0,
  max = 100,
  label,
  thresholds,
  formatValue = defaultFormat,
  variant = "semicircle",
  size = 140,
  caption,
  className,
  style,
  ...props
}) => {
  const labelId = useId();
  const clamped = clamp(value, min, max);
  const fraction = max > min ? (clamped - min) / (max - min) : 0;
  const tone = getGaugeTone(clamped, thresholds);
  const text = formatValue(clamped, min, max);
  const ring = variant === "ring";

  // Both shapes are drawn as one path with pathLength=100 so the dash maps to percent.
  const c = R + STROKE / 2;
  const path = ring
    ? `M ${c} ${STROKE / 2} A ${R} ${R} 0 1 1 ${c - 0.001} ${STROKE / 2}`
    : `M ${STROKE / 2} ${c} A ${R} ${R} 0 0 1 ${c * 2 - STROKE / 2} ${c}`;
  const viewBox = ring ? `0 0 ${c * 2} ${c * 2}` : `0 0 ${c * 2} ${c + STROKE / 2}`;
  const dash = fraction * 100;

  return (
    <div
      {...props}
      role="meter"
      aria-labelledby={labelId}
      aria-valuenow={clamped}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuetext={text}
      className={cx(styles.gauge, styles[variant], styles[tone], className)}
      style={{ width: size, ...style }}
    >
      <div className={styles.dial}>
        <svg viewBox={viewBox} className={styles.svg} aria-hidden="true" focusable="false">
          <path d={path} pathLength={100} className={styles.track} strokeWidth={STROKE} />
          {dash > 0 && (
            <path
              d={path}
              pathLength={100}
              className={styles.fill}
              strokeWidth={STROKE}
              strokeDasharray={`${dash} 100`}
            />
          )}
        </svg>
        <div className={styles.readout} aria-hidden="true">
          <span className={styles.value}>{text}</span>
          {caption && <span className={styles.caption}>{caption}</span>}
        </div>
      </div>
      <div id={labelId} className={styles.label}>
        {label}
      </div>
    </div>
  );
};

export default Gauge;
