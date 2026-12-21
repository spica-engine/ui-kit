import { FC, MouseEvent, ReactNode, Ref, useState } from "react";
import { cx } from "@utils/cx";
import { IconName } from "@utils/iconList";
import Icon from "@atoms/icon/Icon";
import styles from "./InputRow.module.scss";

export type TypeInputRow = {
  label?: ReactNode;
  icon?: IconName;
  /** id of the control the label points at (`<label for>`); omit for non-labelable controls. */
  htmlFor?: string;
  labelId?: string;
  /** The field holds a value: border, dark label and the divider stay on. */
  filled: boolean;
  /** The control has focus (or its dropdown is open). Same look as filled. */
  focused?: boolean;
  invalid?: boolean;
  disabled?: boolean;
  /** Multi-line controls (textarea): the label stays at the top. */
  multiline?: boolean;
  description?: ReactNode;
  descriptionId?: string;
  error?: ReactNode;
  errorId?: string;
  /** Small element at the end of the row (type badge, unit…). */
  suffix?: ReactNode;
  onRowClick?: (e: MouseEvent<HTMLDivElement>) => void;
  children: ReactNode;
  className?: string;
  rowClassName?: string;
  rootRef?: Ref<HTMLDivElement>;
  style?: React.CSSProperties;
};

/**
 * The stand-alone input layout:
 * empty  → no border, small muted label;
 * filled / focused → accent border, dark label, a divider that grows in, then the value.
 */
const InputRow: FC<TypeInputRow> = ({
  label,
  icon,
  htmlFor,
  labelId,
  filled,
  focused = false,
  invalid = false,
  disabled = false,
  multiline = false,
  description,
  descriptionId,
  error,
  errorId,
  suffix,
  onRowClick,
  children,
  className,
  rowClassName,
  rootRef,
  style,
}) => {
  // Focus anywhere inside the row (input, switch, picker trigger) counts as focused.
  const [focusWithin, setFocusWithin] = useState(false);
  const isFocused = focused || focusWithin;
  const active = filled || isFocused;
  return (
    <div ref={rootRef} className={cx(styles.field, disabled && styles.disabled, className)} style={style}>
      <div
        className={cx(
          styles.row,
          active && styles.active,
          isFocused && styles.focused,
          invalid && styles.invalid,
          multiline && styles.multiline,
          rowClassName
        )}
        data-input-row=""
        data-filled={filled || undefined}
        onClick={onRowClick}
        onFocus={() => setFocusWithin(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusWithin(false);
        }}
      >
        {label && (
          <label className={styles.label} htmlFor={htmlFor} id={labelId}>
            {icon && <Icon name={icon} size={12} className={styles.icon} />}
            <span className={styles.labelText}>{label}</span>
          </label>
        )}
        {label && <span className={styles.divider} aria-hidden="true" />}
        <div className={styles.control}>{children}</div>
        {suffix && <div className={styles.suffix}>{suffix}</div>}
      </div>
      {description && (
        <div id={descriptionId} className={styles.description}>
          {description}
        </div>
      )}
      {error && (
        <div id={errorId} className={styles.error} role="alert">
          {error}
        </div>
      )}
    </div>
  );
};

export default InputRow;

/** True when a field value counts as "filled" for the InputRow look. */
export const hasValue = (value: unknown) =>
  value !== undefined &&
  value !== null &&
  value !== "" &&
  !(typeof value === "number" && Number.isNaN(value)) &&
  !(Array.isArray(value) && value.length === 0);
