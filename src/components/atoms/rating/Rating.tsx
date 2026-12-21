import { CSSProperties, FC, KeyboardEvent, ReactNode, useRef, useState } from "react";
import { cx } from "@utils/cx";
import styles from "./Rating.module.scss";

export type TypeRating = {
  /** Current value, from 0 to `max`. Read-only ratings may be fractional (3.7). */
  value: number;
  onChange?: (value: number) => void;
  /** Number of stars (default 5). */
  max?: number;
  /** Allow half steps (0.5, 1.5 …) in input mode. */
  allowHalf?: boolean;
  /** Display only: rendered as one image with a text alternative ("Rated 3.5 out of 5"). */
  readOnly?: boolean;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  /**
   * Accessible name. Input mode: the name of the radio group (default "Rating").
   * Read-only: prefixed to the text alternative ("Quality: Rated 4 out of 5").
   */
  label?: string;
  /** Custom shape drawn with `currentColor` (an SVG). Replaces the star. */
  icon?: ReactNode;
  /** Accessible name of each choice (default "1 star", "3.5 stars"). */
  getValueLabel?: (value: number) => string;
  className?: string;
};

const SIZES = { sm: 16, md: 24, lg: 32 } as const;

const defaultValueLabel = (v: number) => `${v} ${v === 1 ? "star" : "stars"}`;

const format = (v: number) => String(Math.round(v * 10) / 10);

const Star: FC = () => (
  <svg viewBox="-1 -1 26 26" className={styles.svg} aria-hidden="true" focusable="false">
    <path
      d="M12 17.27 18.18 21l-1.64-7.03L22 8.24l-7.19-.61L12 1 9.19 7.63 2 8.24l5.46 4.73L5.82 21z"
      strokeLinejoin="round"
    />
  </svg>
);

const isRtl = (el: Element | null) => !!el && getComputedStyle(el).direction === "rtl";

/**
 * Star rating. Input mode is a radio group (arrow keys, Home / End, hover preview);
 * read-only mode is a single image with a text alternative.
 */
const Rating: FC<TypeRating> = ({
  value,
  onChange,
  max = 5,
  allowHalf = false,
  readOnly = false,
  disabled = false,
  size = "md",
  label,
  icon,
  getValueLabel = defaultValueLabel,
  className,
}) => {
  const groupRef = useRef<HTMLSpanElement | null>(null);
  const radioRefs = useRef<Map<number, HTMLButtonElement | null>>(new Map());
  const [hover, setHover] = useState<number | null>(null);

  const step = allowHalf ? 0.5 : 1;
  const clamped = Math.max(0, Math.min(max, value || 0));
  const shown = !readOnly && hover !== null ? hover : clamped;
  const steps: number[] = [];
  for (let v = step; v <= max + 1e-9; v += step) steps.push(Math.round(v * 2) / 2);

  const style = { "--rating-size": `${SIZES[size]}px` } as CSSProperties;

  const renderStar = (index: number, children?: ReactNode) => {
    const fill = Math.max(0, Math.min(1, shown - index));
    return (
      <span
        key={index}
        className={cx(styles.star, icon !== undefined && styles.custom)}
        style={{ "--fill": `${fill * 100}%` } as CSSProperties}
      >
        <span className={styles.empty} aria-hidden="true">
          {icon ?? <Star />}
        </span>
        <span className={styles.filled} aria-hidden="true">
          {icon ?? <Star />}
        </span>
        {children}
      </span>
    );
  };

  if (readOnly) {
    const text = `${label ? `${label}: ` : ""}Rated ${format(clamped)} out of ${max}`;
    return (
      <span
        role="img"
        aria-label={text}
        className={cx(styles.rating, styles.readOnly, styles[size], className)}
        style={style}
      >
        {Array.from({ length: max }, (_, i) => renderStar(i))}
      </span>
    );
  }

  const selected = steps.find((s) => Math.abs(s - clamped) < 1e-9);
  const tabStop = selected ?? steps[0];

  const select = (v: number) => {
    radioRefs.current.get(v)?.focus();
    if (v !== clamped) onChange?.(v);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, v: number) => {
    const pos = steps.indexOf(v);
    const rtl = isRtl(groupRef.current);
    let next: number | undefined;
    switch (e.key) {
      case "ArrowUp":
        next = steps[Math.min(steps.length - 1, pos + 1)];
        break;
      case "ArrowDown":
        next = steps[Math.max(0, pos - 1)];
        break;
      case "ArrowRight":
      case "ArrowLeft": {
        const forward = (e.key === "ArrowRight") !== rtl;
        next = steps[forward ? Math.min(steps.length - 1, pos + 1) : Math.max(0, pos - 1)];
        break;
      }
      case "Home":
        next = steps[0];
        break;
      case "End":
        next = steps[steps.length - 1];
        break;
      default:
        return;
    }
    e.preventDefault();
    setHover(null);
    select(next);
  };

  const renderRadio = (v: number, half: "first" | "second" | "whole") => (
    <button
      key={v}
      ref={(el) => {
        radioRefs.current.set(v, el);
      }}
      type="button"
      role="radio"
      aria-checked={selected === v}
      aria-label={getValueLabel(v)}
      tabIndex={v === tabStop ? 0 : -1}
      disabled={disabled}
      className={cx(styles.hit, styles[half])}
      onClick={() => select(v)}
      onKeyDown={(e) => onKeyDown(e, v)}
      onPointerMove={(e) => {
        if (e.pointerType === "mouse" && !disabled && hover !== v) setHover(v);
      }}
    />
  );

  return (
    <span
      ref={groupRef}
      role="radiogroup"
      aria-label={label ?? "Rating"}
      aria-disabled={disabled || undefined}
      className={cx(styles.rating, styles[size], disabled && styles.disabled, className)}
      style={style}
      onPointerLeave={() => setHover(null)}
    >
      {Array.from({ length: max }, (_, i) =>
        renderStar(
          i,
          allowHalf ? (
            <>
              {renderRadio(i + 0.5, "first")}
              {renderRadio(i + 1, "second")}
            </>
          ) : (
            renderRadio(i + 1, "whole")
          )
        )
      )}
    </span>
  );
};

export default Rating;
