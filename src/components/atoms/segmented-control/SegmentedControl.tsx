import { KeyboardEvent, useLayoutEffect, useRef, useState } from "react";
import { cx } from "@utils/cx";
import { IconName } from "@utils/iconList";
import Icon from "@atoms/icon/Icon";
import styles from "./SegmentedControl.module.scss";

export type TypeSegmentedOption<V extends string = string> = {
  value: V;
  label: string;
  icon?: IconName;
  disabled?: boolean;
};

export type TypeSegmentedControl<V extends string = string> = {
  options: TypeSegmentedOption<V>[];
  value: V;
  onChange: (value: V) => void;
  /** Accessible name of the group. */
  "aria-label": string;
  size?: "sm" | "md";
  /** Stretch to the parent's width; segments share the space equally. */
  fullWidth?: boolean;
  disabled?: boolean;
  className?: string;
};

type Indicator = { left: number; width: number } | null;

/**
 * A single-choice row of segments (a radio group styled as buttons).
 * Arrow keys, Home and End move focus and select.
 */
const SegmentedControl = <V extends string = string>({
  options,
  value,
  onChange,
  "aria-label": ariaLabel,
  size = "md",
  fullWidth = false,
  disabled = false,
  className,
}: TypeSegmentedControl<V>) => {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const [indicator, setIndicator] = useState<Indicator>(null);

  const selectedIndex = options.findIndex((o) => o.value === value);
  const enabled = options
    .map((o, i) => (!disabled && !o.disabled ? i : -1))
    .filter((i) => i !== -1);
  // Roving tabindex: the selected segment, or the first enabled one when nothing matches.
  const tabStop =
    selectedIndex !== -1 && enabled.includes(selectedIndex) ? selectedIndex : enabled[0];

  // Measure the selected segment so the indicator can slide to it.
  useLayoutEffect(() => {
    const measure = () => {
      const el = refs.current[selectedIndex];
      setIndicator(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
    };
    measure();
    const el = refs.current[selectedIndex];
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (el.parentElement) ro.observe(el.parentElement);
    return () => ro.disconnect();
  }, [selectedIndex, options.length, size, fullWidth]);

  const select = (index: number) => {
    const option = options[index];
    refs.current[index]?.focus();
    if (option.value !== value) onChange(option.value);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!enabled.length) return;
    const pos = enabled.indexOf(index);
    let next: number | undefined;
    switch (e.key) {
      case "ArrowRight":
      case "ArrowDown":
        next = enabled[(pos + 1) % enabled.length];
        break;
      case "ArrowLeft":
      case "ArrowUp":
        next = enabled[(pos - 1 + enabled.length) % enabled.length];
        break;
      case "Home":
        next = enabled[0];
        break;
      case "End":
        next = enabled[enabled.length - 1];
        break;
      default:
        return;
    }
    e.preventDefault();
    select(next);
  };

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      className={cx(
        styles.control,
        styles[size],
        fullWidth && styles.fullWidth,
        disabled && styles.disabled,
        className
      )}
    >
      {indicator && (
        <span
          className={styles.indicator}
          aria-hidden="true"
          style={{ transform: `translateX(${indicator.left}px)`, width: indicator.width }}
        />
      )}
      {options.map((option, index) => {
        const checked = index === selectedIndex;
        const isDisabled = disabled || option.disabled;
        return (
          <button
            key={option.value}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            disabled={isDisabled}
            tabIndex={index === tabStop ? 0 : -1}
            title={option.label}
            className={cx(styles.segment, checked && styles.checked, !indicator && checked && styles.staticFill)}
            onClick={() => select(index)}
            onKeyDown={(e) => handleKeyDown(e, index)}
          >
            {option.icon && <Icon name={option.icon} size={size === "sm" ? 12 : 14} className={styles.icon} />}
            <span className={styles.label}>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default SegmentedControl;
