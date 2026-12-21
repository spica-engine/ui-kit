import FluidContainer, {
  TypeFluidContainer,
} from "components/atoms/fluid-container/FluidContainer";
import React, { FC, useEffect, useState } from "react";
import styles from "./ColorMinimized.module.scss";
import Color from "@atoms/color/Color";
import Button from "@atoms/button/Button";
import Icon from "@atoms/icon/Icon";
import Text from "@atoms/text/Text";
import { cx } from "@utils/cx";
import { toColorInputValue } from "../../normal/color/hex";

export type TypeColorMinimized = {
  value?: string;
  onClear?: () => void;
  onChange?: (value: string) => void;
  /** Accessible name of the colour swatch input. */
  inputAriaLabel?: string;
  /** Accessible name of the clear button. */
  clearButtonAriaLabel?: string;
} & TypeFluidContainer;

const ColorMinimized: FC<TypeColorMinimized> = ({
  value = "#000000",
  onClear,
  onChange,
  inputAriaLabel = "Color",
  clearButtonAriaLabel = "Clear color",
  ...props
}) => {
  const [color, setColor] = useState(value);

  // Follow the `value` prop after mount.
  useEffect(() => {
    setColor(value);
  }, [value]);

  const handleChangeColor = (newValue: string) => {
    setColor(newValue);
    onChange?.(newValue);
  };

  const handleClear = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    setColor("");
    onChange?.("");
    onClear?.();
  };

  const swatchValue = toColorInputValue(color);

  return (
    <FluidContainer
      alignment="leftCenter"
      dimensionX="fill"
      {...props}
      className={cx(styles.colorMinimized, props.className)}
      root={{
        dimensionX: "fill",
        alignment: "leftCenter",
        children: (
          <Color
            value={swatchValue}
            onChange={handleChangeColor}
            prefixProps={{
              children: (
                <input
                  type="color"
                  className={styles.swatch}
                  value={swatchValue}
                  aria-label={inputAriaLabel}
                  onChange={(e) => handleChangeColor(e.target.value)}
                />
              ),
            }}
            rootProps={{
              children: color ? (
                <Text className={styles.value} title={color}>
                  {color}
                </Text>
              ) : null,
            }}
          />
        ),
        ...props.root,
      }}
      suffix={{
        dimensionX: "hug",
        alignment: "center",
        children: (
          <Button
            children={<Icon name="close" />}
            color="transparent"
            onClick={handleClear}
            className={styles.closeIcon}
            aria-label={clearButtonAriaLabel}
            type="button"
          />
        ),
        ...props.suffix,
      }}
    />
  );
};

export default ColorMinimized;
