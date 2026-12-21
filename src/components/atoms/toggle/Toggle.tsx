import { ButtonHTMLAttributes, MouseEvent, ReactNode, Ref, useState } from "react";
import { cx } from "@utils/cx";
import { IconName } from "@utils/iconList";
import Icon from "@atoms/icon/Icon";
import styles from "./Toggle.module.scss";

export type TypeToggleSize = "sm" | "md";
export type TypeToggleVariant = "default" | "outline";

export type TypeToggle = {
  /** Controlled pressed state. */
  pressed?: boolean;
  /** Initial pressed state when uncontrolled. */
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  icon?: IconName;
  /** Visible label. For an icon-only toggle pass `aria-label` instead. */
  children?: ReactNode;
  size?: TypeToggleSize;
  /** `default`: transparent until hovered or pressed. `outline`: always bordered. */
  variant?: TypeToggleVariant;
  ref?: Ref<HTMLButtonElement>;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "type">;

/** A two-state button (aria-pressed), e.g. bold on/off or "show archived". */
const Toggle = ({
  pressed,
  defaultPressed = false,
  onPressedChange,
  icon,
  children,
  size = "md",
  variant = "default",
  className,
  onClick,
  ref,
  ...props
}: TypeToggle) => {
  const [internal, setInternal] = useState(defaultPressed);
  const isControlled = pressed !== undefined;
  const isPressed = isControlled ? pressed : internal;
  const iconOnly = !!icon && (children === undefined || children === null || children === "");

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    const next = !isPressed;
    if (!isControlled) setInternal(next);
    onPressedChange?.(next);
  };

  return (
    <button
      ref={ref}
      type="button"
      {...props}
      aria-pressed={isPressed}
      data-state={isPressed ? "on" : "off"}
      title={props.title ?? (typeof children === "string" ? children : undefined)}
      className={cx(
        styles.toggle,
        styles[size],
        styles[variant],
        isPressed && styles.pressed,
        iconOnly && styles.iconOnly,
        className
      )}
      onClick={handleClick}
    >
      {icon && <Icon name={icon} size={size === "sm" ? 12 : 14} className={styles.icon} />}
      {!iconOnly && children !== undefined && <span className={styles.label}>{children}</span>}
    </button>
  );
};

export default Toggle;
