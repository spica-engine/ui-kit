import { ChangeEvent, FC, InputHTMLAttributes, memo, useId } from "react";
import styles from "./Color.module.scss";
import Text from "@atoms/text/Text";
import FluidContainer, { TypeFluidContainer } from "@atoms/fluid-container/FluidContainer";
import { TypeFlexElement } from "@atoms/flex-element/FlexElement";
import { cx } from "@utils/cx";

// <input type="color"> only accepts "#rrggbb"; anything else logs a console warning.
const toInputColor = (value?: string) => {
  if (!value) return "#000000";
  if (/^#[0-9a-f]{6}$/i.test(value)) return value.toLowerCase();
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(value);
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`.toLowerCase();
  return "#000000";
};

export type TypeColor = {
  value: string;
  prefixProps?: TypeFlexElement;
  rootProps?: TypeFlexElement;
  onChange?: (value: string) => void;
  /** Accessible name of the native colour input (defaults to "Color"). */
  inputLabel?: string;
  /** Extra props for the native <input type="color">. */
  inputProps?: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "onChange">;
};

const Color: FC<TypeColor & TypeFluidContainer> = ({
  value = "#000000",
  prefixProps,
  rootProps,
  onChange,
  inputLabel = "Color",
  inputProps,
  ...props
}) => {
  const textId = useId();
  const handleChangeColor = (event: ChangeEvent<HTMLInputElement>) => {
    onChange?.(event.target.value);
  };

  return (
    <FluidContainer
      dimensionY={36}
      prefix={{
        children: (
          <input
            aria-label={inputLabel}
            aria-describedby={value ? textId : undefined}
            {...inputProps}
            type="color"
            value={toInputColor(value)}
            onChange={handleChangeColor}
          />
        ),
        ...prefixProps,
      }}
      root={{
        alignment: "leftCenter",
        children: value && (
          <Text id={textId} className={styles.value} title={value}>
            {value}
          </Text>
        ),
        ...rootProps,
      }}
      {...props}
      className={cx(props?.className, styles.color)}
    />
  );
};

export default memo(Color);
