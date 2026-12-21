import { FC, HTMLAttributes, ReactNode } from "react";
import { cx } from "@utils/cx";
import { IconName } from "@utils/iconList";
import Icon from "@atoms/icon/Icon";
import styles from "./Alert.module.scss";

export type TypeAlertTone = "info" | "success" | "warning" | "danger";

export type TypeAlert = {
  tone?: TypeAlertTone;
  /** Bold first line. */
  title?: ReactNode;
  /** Body text. */
  children?: ReactNode;
  /** Leading icon. Defaults to one per tone; `null` hides it. */
  icon?: IconName | null;
  /** Buttons or links shown under the text. */
  actions?: ReactNode;
  /** Shows a close button that calls this. */
  onDismiss?: () => void;
  /** Accessible name of the close button. */
  dismissLabel?: string;
  /** `soft`: tinted background (default), `outline`: border only. */
  variant?: "soft" | "outline";
  /**
   * Announce the alert to screen readers when it appears. Only set it for alerts that
   * show up in response to something (a failed save, a lost connection), not for static
   * page content.
   * - `warning` / `danger` get `role="alert"` (assertive, interrupts the reader).
   * - `info` / `success` get `role="status"` (polite, read when the reader is idle).
   * Without `live` the alert has no role: it is ordinary content, read in document order,
   * so static banners are not announced as interruptions on page load.
   */
  live?: boolean;
} & Omit<HTMLAttributes<HTMLDivElement>, "title" | "role">;

const defaultIcons: Record<TypeAlertTone, IconName> = {
  info: "information",
  success: "checkCircle",
  warning: "warning",
  danger: "alertCircle",
};

/** An inline message or banner. */
const Alert: FC<TypeAlert> = ({
  tone = "info",
  title,
  children,
  icon,
  actions,
  onDismiss,
  dismissLabel = "Dismiss",
  variant = "soft",
  live = false,
  className,
  ...props
}) => {
  const iconName = icon === undefined ? defaultIcons[tone] : icon;
  const role = live ? (tone === "warning" || tone === "danger" ? "alert" : "status") : undefined;
  return (
    <div
      {...props}
      role={role}
      className={cx(styles.alert, styles[tone], styles[variant], className)}
    >
      {iconName && (
        <span className={styles.icon} aria-hidden="true">
          <Icon name={iconName} size={16} />
        </span>
      )}
      <div className={styles.content}>
        {title && <div className={styles.title}>{title}</div>}
        {children && <div className={styles.body}>{children}</div>}
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
      {onDismiss && (
        <button type="button" className={styles.dismiss} aria-label={dismissLabel} onClick={onDismiss}>
          <Icon name="close" size={12} />
        </button>
      )}
    </div>
  );
};

export default Alert;
