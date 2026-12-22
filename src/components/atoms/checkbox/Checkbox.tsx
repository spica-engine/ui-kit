import React, {
  type ChangeEventHandler,
  type FC,
  memo,
  type ReactNode,
  useRef,
  useEffect,
  useId,
  type InputHTMLAttributes,
} from "react";
import styles from "./Checkbox.module.scss";
import FluidContainer, { TypeFluidContainer } from "../fluid-container/FluidContainer";
import Text, { TypeText } from "../text/Text";
import { cx } from "@utils/cx";

export type TypeCheckbox = {
  checked?: boolean;
  disabled?: boolean;
  label?: ReactNode;
  indeterminate?: boolean;
  labelProps?: TypeText;
  /** Receives the real change event of the native checkbox (`e.target.checked` is the new value). */
  onChange?: ChangeEventHandler<HTMLInputElement>;
  checkBoxClassName?: string;
  id?: string;
  /** Extra props for the native <input type="checkbox"> (name, value, required…). */
  inputProps?: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "checked" | "onChange">;
};

const Checkbox: FC<TypeCheckbox & TypeFluidContainer> = ({
  checked = false,
  disabled = false,
  label,
  indeterminate = false,
  labelProps,
  onChange,
  id,
  checkBoxClassName,
  inputProps,
  ...rest
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const generatedId = useId();
  const inputId = id ?? generatedId;

  // aria-* props belong to the native input, not the wrapper div.
  const ariaProps: Record<string, unknown> = {};
  const props: Record<string, unknown> = {};
  Object.entries(rest).forEach(([key, value]) => {
    if (key.startsWith("aria-")) ariaProps[key] = value;
    else props[key] = value;
  });
  const containerProps = props as TypeFluidContainer;

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  const handleContainerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    containerProps.onClick?.(e);
    if (disabled || e.defaultPrevented) return;
    const target = e.target as HTMLElement;
    // Clicks on the input or its <label> already toggle the checkbox natively.
    if (target === inputRef.current || target.closest("label")) return;
    inputRef.current?.click();
  };

  const labelContent = label !== undefined && label !== null && label !== "" ? label : null;

  return (
    <FluidContainer
      {...containerProps}
      onClick={handleContainerClick}
      dimensionY={containerProps.dimensionY ?? 36}
      className={cx(containerProps.className, styles.container, disabled && styles.disabled)}
      prefix={{
        children: (
          <span className={cx(styles.checkbox, indeterminate && styles.indeterminate, checkBoxClassName)}>
            <input
              {...inputProps}
              {...ariaProps}
              id={inputId}
              ref={inputRef}
              type="checkbox"
              className={cx(styles.input, inputProps?.className)}
              checked={checked}
              disabled={disabled}
              aria-checked={indeterminate ? "mixed" : undefined}
              onChange={(e) => {
                if (disabled) return;
                onChange?.(e);
              }}
            />
            <span className={styles.box} aria-hidden="true" />
          </span>
        ),
        ...containerProps.prefix,
      }}
      root={{
        children: labelContent ? (
          <label htmlFor={inputId} className={styles.label}>
            <Text {...labelProps}>{labelContent}</Text>
          </label>
        ) : null,
        ...containerProps.root,
      }}
    />
  );
};

export default memo(Checkbox);
