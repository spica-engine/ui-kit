import { FC, memo } from "react";
import styles from "./Boolean.module.scss";
import { cx } from "@utils/cx";

export type TypeInputBooleanMinimized = {
  checked: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
  /** Accessible name of the toggle (e.g. the field title). */
  "aria-label"?: string;
  "aria-labelledby"?: string;
};

const InputBooleanMinimized: FC<TypeInputBooleanMinimized> = ({
  checked,
  disabled = false,
  onChange,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
}) => {
  const handleClick = () => {
    if (!disabled && onChange) {
      onChange(!checked);
    }
  };

  const text = checked ? "true" : "false";

  // Without onChange this is a read-only display, not a control: plain text, not focusable.
  if (!onChange) {
    return (
      <span className={cx(styles.bool, checked ? styles.boolTrue : styles.boolFalse, disabled && styles.disabled)}>
        {text}
      </span>
    );
  }

  return (
    <span
      className={cx(styles.bool, checked ? styles.boolTrue : styles.boolFalse, disabled && styles.disabled)}
      onClick={handleClick}
      role="checkbox"
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      // The name must contain the visible text ("true"/"false"), or speech users can't target it.
      aria-label={ariaLabelledBy || !ariaLabel ? undefined : `${ariaLabel}: ${text}`}
      aria-labelledby={ariaLabelledBy}
      tabIndex={disabled ? -1 : 0}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !disabled) {
          e.preventDefault();
          onChange(!checked);
        }
      }}
    >
      {text}
    </span>
  );
};


export default memo(InputBooleanMinimized);
