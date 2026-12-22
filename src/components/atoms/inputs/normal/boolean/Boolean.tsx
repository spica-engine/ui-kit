import { FC, memo, useId, useRef } from "react";
import { cx } from "@utils/cx";
import InputRow from "../shared/InputRow";
import styles from "./Boolean.module.scss";
import { TypeFlexElement } from "@atoms/flex-element/FlexElement";
import { IconName } from "@utils/iconList";

export type TypeBooleanInput = {
  checked?: boolean;
  label?: string;
  hideLabel?: boolean;
  disabled?: boolean;
  description?: string;
  onChange?: (checked: boolean) => void;
  iconName?: IconName;
  className?: string;
  /** Show "true"/"false" text next to the toggle (off by default; `hideLabel` still hides it). */
  showValueLabel?: boolean;
  /** Show the small type badge next to the label (hidden by default). */
  showTypeBadge?: boolean;
};

const BooleanInput: FC<TypeBooleanInput & TypeFlexElement> = ({
  checked = false,
  disabled = false,
  label,
  hideLabel = false,
  description,
  onChange,
  iconName = "fieldBoolean" as IconName,
  className,
  showValueLabel = false,
  showTypeBadge = false,
  "aria-label": ariaLabel,
  ...props
}) => {
  const id = useId();
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  const switchRef = useRef<HTMLDivElement>(null);
  const handleToggle = () => {
    if (!disabled) onChange?.(!checked);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      handleToggle();
    }
  };

  return (
    <InputRow
      className={cx(styles.field, className)}
      style={props.style}
      label={label}
      icon={iconName}
      labelId={labelId}
      filled={checked}
      disabled={disabled}
      description={description}
      descriptionId={descriptionId}
      suffix={showTypeBadge ? <span className={styles.fieldType}>boolean</span> : undefined}
      onRowClick={(e) => {
        // Clicking the label area moves focus to the switch (the switch itself toggles).
        if (!(e.target as HTMLElement).closest('[role="switch"]')) switchRef.current?.focus();
      }}
    >
      <div className={styles.toggleRow}>
        <div
          ref={switchRef}
          role="switch"
          aria-checked={checked}
          aria-disabled={disabled || undefined}
          aria-label={label ? undefined : ariaLabel}
          aria-labelledby={label ? labelId : undefined}
          aria-describedby={description ? descriptionId : undefined}
          tabIndex={disabled ? -1 : 0}
          onClick={handleToggle}
          onKeyDown={handleKeyDown}
          className={cx(styles.toggle, checked && styles.toggleOn, disabled && styles.toggleDisabled)}
        />
        {showValueLabel && !hideLabel && (
          <span className={styles.toggleLabel} aria-hidden="true">
            {checked ? "true" : "false"}
          </span>
        )}
      </div>
    </InputRow>
  );
};

export default memo(BooleanInput);
