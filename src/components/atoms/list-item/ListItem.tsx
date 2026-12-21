import { FC, KeyboardEvent, memo, MouseEvent } from "react";
import styles from "./ListItem.module.scss";
import FluidContainer, { TypeFluidContainer } from "../fluid-container/FluidContainer";
import Text from "../text/Text";
import { cx } from "@utils/cx";

export type TypeListItem = {
  label: string;
  active?: boolean;
  disabled?: boolean;
} & TypeFluidContainer;

const ListItem: FC<TypeListItem> = ({
  label,
  active,
  disabled,
  onClick,
  onKeyDown,
  className,
  root,
  ...props
}) => {
  const handleClick = (e: MouseEvent<HTMLDivElement>) => {
    if (disabled) return;
    onClick?.(e);
  };
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || disabled || !onClick) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick(e as unknown as MouseEvent<HTMLDivElement>);
    }
  };
  const interactive = !!onClick;
  return (
    <FluidContainer
      dimensionX="fill"
      dimensionY={36}
      alignment="leftCenter"
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? (disabled ? -1 : 0) : undefined}
      aria-disabled={disabled || undefined}
      aria-current={active || undefined}
      {...props}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={cx(styles.item, active && styles.active, disabled && styles.disabled, className)}
      root={{
        dimensionX: "fill",
        ...root,
        children: root?.children ?? (
          <Text dimensionX="fill" className={cx(root?.className, styles.displayer)}>
            {label}
          </Text>
        ),
      }}
    />
  );
};

export default memo(ListItem);
