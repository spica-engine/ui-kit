import { ReactNode, useId } from "react";
import { cx } from "@utils/cx";
import styles from "./RadioGroup.module.scss";

export type TypeRadioOption<V extends string = string> = {
  value: V;
  label: ReactNode;
  /** Secondary text shown under the label. */
  description?: ReactNode;
  disabled?: boolean;
};

export type TypeRadioGroup<V extends string = string> = {
  options: TypeRadioOption<V>[];
  /** The selected value; `undefined`/`null` means nothing is selected. */
  value?: V | null;
  onChange: (value: V) => void;
  /** Group accessible name (rendered as the legend). */
  label: ReactNode;
  /** Keep the legend for assistive tech but hide it visually. */
  hideLabel?: boolean;
  /** Native radio `name`; generated when omitted. */
  name?: string;
  orientation?: "vertical" | "horizontal";
  disabled?: boolean;
  className?: string;
};

/** A set of mutually exclusive options built on native radio inputs. */
const RadioGroup = <V extends string = string>({
  options,
  value,
  onChange,
  label,
  hideLabel = false,
  name,
  orientation = "vertical",
  disabled = false,
  className,
}: TypeRadioGroup<V>) => {
  const autoId = useId();
  const baseId = `radio${autoId}`;
  const groupName = name ?? baseId;

  return (
    <fieldset
      className={cx(styles.group, disabled && styles.disabled, className)}
      disabled={disabled}
    >
      <legend className={cx(styles.legend, hideLabel && styles.srOnly)}>{label}</legend>
      <div className={cx(styles.options, styles[orientation])}>
        {options.map((option, index) => {
          const id = `${baseId}-${index}`;
          const labelId = `${id}-label`;
          const descId = option.description ? `${id}-desc` : undefined;
          const isDisabled = disabled || option.disabled;
          return (
            <label
              key={option.value}
              htmlFor={id}
              className={cx(styles.option, isDisabled && styles.optionDisabled)}
            >
              <input
                id={id}
                type="radio"
                className={styles.input}
                name={groupName}
                value={option.value}
                checked={value === option.value}
                disabled={isDisabled}
                // Name from the label text only; the description is announced separately.
                aria-labelledby={labelId}
                aria-describedby={descId}
                onChange={() => onChange(option.value)}
              />
              <span className={styles.circle} aria-hidden="true" />
              <span className={styles.text}>
                <span id={labelId} className={styles.label}>
                  {option.label}
                </span>
                {option.description && (
                  <span id={descId} className={styles.description}>
                    {option.description}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
};

export default RadioGroup;
