import { ChangeEvent, CSSProperties, ReactNode, useId } from "react";
import { cx } from "@utils/cx";
import styles from "./Slider.module.scss";

export type TypeSliderValue = number | [number, number];

export type TypeSliderMark = { value: number; label?: ReactNode };

export type TypeSlider<T extends TypeSliderValue = TypeSliderValue> = {
  /** A number for a single thumb, a `[low, high]` pair for a range. */
  value: T;
  onChange: (value: T) => void;
  /** Accessible name; also shown above the track unless `hideLabel`. */
  label: string;
  hideLabel?: boolean;
  min?: number;
  max?: number;
  step?: number;
  /** Show the current value (formatted) next to the label. */
  showValue?: boolean;
  /** Formats the value for display and for `aria-valuetext`. */
  formatValue?: (value: number) => string;
  /** Labelled positions under the track. */
  marks?: TypeSliderMark[];
  disabled?: boolean;
  className?: string;
};

const THUMB = 16;

const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi);

/**
 * Horizontal position of `n` inside the track. Native range thumbs travel over
 * `100% - thumb width`, so the fill and marks use the same geometry to line up.
 */
const position = (fraction: number) =>
  `calc(${THUMB / 2}px + ${fraction} * (100% - ${THUMB}px))`;

/** Pick a single value or a range on a horizontal track (native range inputs). */
const Slider = <T extends TypeSliderValue>({
  value,
  onChange,
  label,
  hideLabel = false,
  min = 0,
  max = 100,
  step = 1,
  showValue = false,
  formatValue = String,
  marks,
  disabled = false,
  className,
}: TypeSlider<T>) => {
  const labelId = useId();
  const isRange = Array.isArray(value);
  const span = max - min || 1;
  const fractionOf = (n: number) => (clamp(n, min, max) - min) / span;

  const low = isRange ? clamp(value[0], min, max) : min;
  const high = isRange ? clamp(value[1], min, max) : clamp(value as number, min, max);

  const emitLow = (e: ChangeEvent<HTMLInputElement>) => {
    // The low thumb may not pass the high one.
    const next = Math.min(Number(e.target.value), high);
    onChange([next, high] as T);
  };
  const emitHigh = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = Number(e.target.value);
    if (!isRange) {
      onChange(raw as T);
      return;
    }
    onChange([low, Math.max(raw, low)] as T);
  };

  const display = isRange
    ? `${formatValue(low)} – ${formatValue(high)}`
    : formatValue(high);

  const fill: CSSProperties = {
    left: isRange ? position(fractionOf(low)) : 0,
    right: `calc(100% - ${position(fractionOf(high))})`,
  };

  const common = {
    type: "range" as const,
    min,
    max,
    step,
    disabled,
    className: styles.input,
  };

  return (
    <div className={cx(styles.slider, disabled && styles.disabled, className)}>
      {(!hideLabel || showValue) && (
        <div className={styles.header}>
          {!hideLabel && (
            <span id={labelId} className={styles.label}>
              {label}
            </span>
          )}
          {showValue && (
            <span className={styles.value} aria-hidden="true" title={display}>
              {display}
            </span>
          )}
        </div>
      )}
      <div
        className={styles.track}
        role={isRange ? "group" : undefined}
        aria-labelledby={isRange && !hideLabel ? labelId : undefined}
        aria-label={isRange && hideLabel ? label : undefined}
      >
        <span className={styles.rail} aria-hidden="true" />
        <span className={styles.fill} style={fill} aria-hidden="true" />
        {isRange && (
          <input
            {...common}
            value={low}
            aria-label={`${label} minimum`}
            aria-valuetext={formatValue(low)}
            onChange={emitLow}
            // When both thumbs sit at the top end, the low one must stay grabbable.
            style={{ zIndex: low > min + span / 2 ? 3 : 2 }}
          />
        )}
        <input
          {...common}
          value={high}
          aria-label={isRange ? `${label} maximum` : hideLabel ? label : undefined}
          aria-labelledby={!isRange && !hideLabel ? labelId : undefined}
          aria-valuetext={formatValue(high)}
          onChange={emitHigh}
          style={{ zIndex: 2 }}
        />
      </div>
      {marks && marks.length > 0 && (
        <div className={styles.marks} aria-hidden="true">
          {marks.map((mark) => {
            const f = fractionOf(mark.value);
            const text = mark.label ?? formatValue(mark.value);
            const active = isRange ? mark.value >= low && mark.value <= high : mark.value <= high;
            return (
              <span
                key={mark.value}
                className={cx(styles.mark, active && styles.markActive)}
                // Shift each label by its own fraction so edge labels stay inside the box.
                style={{
                  left: position(f),
                  transform: `translateX(${-f * 100}%)`,
                  maxWidth: `${100 / marks.length}%`,
                }}
                title={typeof text === "string" ? text : undefined}
              >
                <span className={styles.tick} style={{ left: `calc(${f * 100}% - ${f}px)` }} />
                <span className={styles.markText}>{text}</span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Slider;
