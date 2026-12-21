import { FC, HTMLAttributes, ReactNode } from "react";
import { cx } from "@utils/cx";
import { IconName } from "@utils/iconList";
import Icon from "../icon/Icon";
import styles from "./Badge.module.scss";

export type TypeBadgeTone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";

export type TypeBadge = {
  children: ReactNode;
  tone?: TypeBadgeTone;
  /** `soft`: tinted background (default), `solid`: filled, `outline`: border only. */
  appearance?: "soft" | "solid" | "outline";
  size?: "sm" | "md";
  icon?: IconName;
  /** A small status dot before the text. */
  dot?: boolean;
  /** Monospace text, for codes such as HTTP methods or ids. */
  mono?: boolean;
} & HTMLAttributes<HTMLSpanElement>;

/** A short status or category label. */
const Badge: FC<TypeBadge> = ({
  children,
  tone = "neutral",
  appearance = "soft",
  size = "md",
  icon,
  dot = false,
  mono = false,
  className,
  ...props
}) => (
  <span
    {...props}
    className={cx(
      styles.badge,
      styles[tone],
      styles[appearance],
      styles[size],
      mono && styles.mono,
      className
    )}
  >
    {dot && <span className={styles.dot} aria-hidden="true" />}
    {icon && <Icon name={icon} size={size === "sm" ? 10 : 12} className={styles.icon} />}
    <span className={styles.label}>{children}</span>
  </span>
);

export default Badge;

export type TypeStatusDot = {
  tone?: TypeBadgeTone;
  /** Pulsing ring for "live" states (running, connecting). Off with reduced motion. */
  pulse?: boolean;
  /** Accessible text. Without it the dot is decorative (aria-hidden). */
  label?: string;
  size?: number;
  className?: string;
};

/** A coloured dot for health/status indicators. */
export const StatusDot: FC<TypeStatusDot> = ({
  tone = "success",
  pulse = false,
  label,
  size = 8,
  className,
}) => (
  <span
    className={cx(styles.statusDot, styles[tone], pulse && styles.pulse, className)}
    style={{ width: size, height: size }}
    role={label ? "img" : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : true}
  />
);
