import { KeyboardEvent, useRef, useState } from "react";
import { cx } from "@utils/cx";
import { IconName } from "@utils/iconList";
import Toggle, { TypeToggleSize, TypeToggleVariant } from "./Toggle";
import styles from "./ToggleGroup.module.scss";

export type TypeToggleGroupItem = {
  value: string;
  /** Visible label. Icon-only items need `aria-label`. */
  label?: string;
  icon?: IconName;
  "aria-label"?: string;
  disabled?: boolean;
};

type TypeToggleGroupBase = {
  items: TypeToggleGroupItem[];
  /** Accessible name of the group. */
  "aria-label": string;
  size?: TypeToggleSize;
  variant?: TypeToggleVariant;
  orientation?: "horizontal" | "vertical";
  disabled?: boolean;
  className?: string;
};

export type TypeToggleGroupSingle = TypeToggleGroupBase & {
  /** `single`: at most one item is pressed. */
  type: "single";
  /** The pressed item's value, or "" for none. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Keep one item pressed: clicking the pressed item does not clear it. */
  required?: boolean;
};

export type TypeToggleGroupMultiple = TypeToggleGroupBase & {
  /** `multiple`: any number of items can be pressed. */
  type: "multiple";
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  required?: never;
};

export type TypeToggleGroup = TypeToggleGroupSingle | TypeToggleGroupMultiple;

/**
 * A set of toggle buttons. Arrow keys move focus between items (following the visual
 * direction in right-to-left layouts), Home/End jump to the ends, Space/Enter toggle.
 * The group is a single Tab stop.
 */
const ToggleGroup = (props: TypeToggleGroup) => {
  const {
    items,
    "aria-label": ariaLabel,
    size = "md",
    variant = "default",
    orientation = "horizontal",
    disabled = false,
    className,
  } = props;

  const [internal, setInternal] = useState<string | string[]>(
    props.defaultValue ?? (props.type === "multiple" ? [] : "")
  );
  const isControlled = props.value !== undefined;
  const current = isControlled ? props.value! : internal;
  const pressedValues = Array.isArray(current) ? current : current ? [current] : [];

  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const [focusIndex, setFocusIndex] = useState<number | null>(null);

  const enabled = items
    .map((item, i) => (!disabled && !item.disabled ? i : -1))
    .filter((i) => i !== -1);

  // Roving tabindex: the last focused item, else the first pressed one, else the first enabled.
  const firstPressed = enabled.find((i) => pressedValues.includes(items[i].value));
  const tabStop =
    focusIndex !== null && enabled.includes(focusIndex)
      ? focusIndex
      : (firstPressed ?? enabled[0]);

  const setValue = (itemValue: string, pressed: boolean) => {
    if (props.type === "multiple") {
      const base = pressedValues.filter((v) => v !== itemValue);
      // Keep the items' order rather than the click order.
      const next = pressed
        ? items.map((i) => i.value).filter((v) => v === itemValue || base.includes(v))
        : base;
      if (!isControlled) setInternal(next);
      props.onValueChange?.(next);
    } else {
      if (!pressed && props.required) return;
      const next = pressed ? itemValue : "";
      if (!isControlled) setInternal(next);
      props.onValueChange?.(next);
    }
  };

  const move = (index: number) => {
    setFocusIndex(index);
    refs.current[index]?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!enabled.length) return;
    const pos = enabled.indexOf(index);
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const nextKeys =
      orientation === "vertical" ? ["ArrowDown"] : [rtl ? "ArrowLeft" : "ArrowRight"];
    const prevKeys = orientation === "vertical" ? ["ArrowUp"] : [rtl ? "ArrowRight" : "ArrowLeft"];
    let next: number | undefined;
    if (nextKeys.includes(e.key)) next = enabled[(pos + 1) % enabled.length];
    else if (prevKeys.includes(e.key)) next = enabled[(pos - 1 + enabled.length) % enabled.length];
    else if (e.key === "Home") next = enabled[0];
    else if (e.key === "End") next = enabled[enabled.length - 1];
    else return;
    e.preventDefault();
    move(next);
  };

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      data-orientation={orientation}
      className={cx(styles.group, styles[size], styles[variant], styles[orientation], className)}
    >
      {items.map((item, index) => {
        const isPressed = pressedValues.includes(item.value);
        return (
          <Toggle
            key={item.value}
            ref={(el) => {
              refs.current[index] = el;
            }}
            pressed={isPressed}
            onPressedChange={(pressed) => setValue(item.value, pressed)}
            icon={item.icon}
            aria-label={item["aria-label"]}
            title={item.label ?? item["aria-label"]}
            size={size}
            variant={variant}
            disabled={disabled || item.disabled}
            tabIndex={index === tabStop ? 0 : -1}
            className={styles.item}
            onFocus={() => setFocusIndex(index)}
            onKeyDown={(e) => handleKeyDown(e, index)}
          >
            {item.label}
          </Toggle>
        );
      })}
    </div>
  );
};

export default ToggleGroup;
