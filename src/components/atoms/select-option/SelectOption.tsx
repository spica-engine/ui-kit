import { FC, KeyboardEvent, memo, MouseEvent } from "react";
import styles from "./SelectOption.module.scss";
import FluidContainer, { TypeFluidContainer } from "../fluid-container/FluidContainer";
import Text from "../text/Text";
import { cx } from "@utils/cx";

export type TypeLabeledValue = {
  value: string | number;
  label: string;
  description?: string;
};

export type TypeSelectOption = {
  option: string | number | TypeLabeledValue;
  selected?: boolean;
  multiple?: boolean;
  disabled?: boolean;
  /** Marks the keyboard-highlighted option (aria-activedescendant target). */
  active?: boolean;
};

/**
 * A single option of a listbox (`role="option"`). Render it inside an element with
 * `role="listbox"`. When `disabled`, clicks are ignored.
 */
const SelectOption: FC<TypeSelectOption & TypeFluidContainer> = ({
  option,
  selected,
  multiple,
  disabled,
  active,
  onClick,
  onKeyDown,
  className,
  root,
  ...props
}) => {
  const { label, description } =
    typeof option === "object"
      ? { label: option.label, description: option.description }
      : { label: String(option), description: undefined };

  const handleClick = (e: MouseEvent<HTMLDivElement>) => {
    if (disabled) return;
    onClick?.(e);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || disabled) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick?.(e as unknown as MouseEvent<HTMLDivElement>);
    }
  };

  return (
    <FluidContainer
      dimensionX="fill"
      alignment="leftCenter"
      role="option"
      aria-selected={!!selected}
      aria-disabled={disabled || undefined}
      gap={8}
      suffix={
        description
          ? {
              children: (
                <Text variant="secondary" size="small" className={styles.description}>
                  {description}
                </Text>
              ),
              dimensionX: "hug",
              alignment: "rightCenter",
            }
          : undefined
      }
      {...props}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      prefix={
        multiple
          ? {
              children: (
                <span className={cx(styles.box, selected && styles.boxChecked)} aria-hidden="true" />
              ),
              dimensionX: "hug",
              ...props.prefix,
            }
          : props.prefix
      }
      root={{
        dimensionX: "fill",
        alignment: "leftCenter",
        ...root,
        children: root?.children ?? (
          <Text className={cx(root?.className, styles.displayer)}>{label}</Text>
        ),
      }}
      className={cx(
        styles.option,
        selected && styles.selected,
        disabled && styles.disabled,
        active && styles.active,
        className
      )}
    />
  );
};

export default memo(SelectOption);
