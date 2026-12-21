import { FC, memo, ReactNode, useId } from "react";
import styles from "./Switch.module.scss";
import FlexElement, { TypeFlexElement } from "../flex-element/FlexElement";
import { cx } from "@utils/cx";

export type TypeSwitch = {
  checked: boolean;
  disabled?: boolean;
  containerProps?: TypeFlexElement;
  onChange?: (checked: boolean) => void;
  size?: "large" | "medium" | "small" | "extra-small";
  /** Visible label rendered next to the switch (also used as its accessible name). */
  label?: ReactNode;
  /** Accessible name when there is no visible label. */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  id?: string;
  name?: string;
  className?: string;
};

const sizeClasses = {
  large: styles.large,
  medium: styles.medium,
  small: styles.small,
  "extra-small": styles.extraSmall,
};

const Switch: FC<TypeSwitch> = ({
  checked,
  disabled = false,
  containerProps,
  onChange,
  size = "medium",
  label,
  id,
  name,
  className,
  ...aria
}) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  const handleToggle = () => {
    if (!disabled) {
      onChange?.(!checked);
    }
  };

  const sizeClass = sizeClasses[size];

  return (
    <FlexElement {...containerProps}>
      <label className={cx(styles.switch, disabled && styles.disabled, sizeClass, className)}>
        <input
          {...aria}
          id={inputId}
          name={name}
          type="checkbox"
          role="switch"
          className={styles.input}
          checked={checked}
          aria-checked={checked}
          disabled={disabled}
          onChange={handleToggle}
        />
        <span className={styles.slider} aria-hidden="true" />
      </label>
      {label !== undefined && label !== null && label !== "" && (
        <label htmlFor={inputId} className={cx(styles.label, disabled && styles.disabled)}>
          {label}
        </label>
      )}
    </FlexElement>
  );
};

export default memo(Switch);
