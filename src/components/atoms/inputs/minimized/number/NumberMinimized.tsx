import FluidContainer, { TypeFluidContainer } from "@atoms/fluid-container/FluidContainer";
import Text from "@atoms/text/Text";
import { cx } from "@utils/cx";
import React, { FC, memo } from "react";
import styles from "./NumberMinimized.module.scss";

export type TypeNumberMinimized = {
  onClear?: () => void;
  value?: number;
  options?: number[];
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
  onChange?: (value: number) => void;
} & TypeFluidContainer;

const NumberMinimized: FC<TypeNumberMinimized> = ({
  value,
  // Typed for API compatibility; consumed here so they don't fall through to the DOM <div>.
  onClear: _onClear,
  options: _options,
  inputProps: _inputProps,
  onChange: _onChange,
  ...props
}) => {
  return (
    <FluidContainer
      alignment="leftCenter"
      dimensionX="fill"
      {...props}
      className={cx(styles.numberMinimized, props.className)}
      root={{
        dimensionX: "fill",
        alignment: "leftCenter",
        children: (
          <Text size="medium">{value !== undefined ? String(value) : ""}</Text>
        ),
        ...props.root,
      }}
    />
  );
};

export default memo(NumberMinimized);
