import { ChangeEvent, FC, memo, useEffect, useId, useState } from "react";
import styles from "./Color.module.scss";
import { TypeFluidContainer } from "@atoms/fluid-container/FluidContainer";
import BaseInput from "@atoms/base-input/BaseInput";
import Color from "@atoms/color/Color";
import Icon from "@atoms/icon/Icon";
import Text from "@atoms/text/Text";
import { TypeFlexElement } from "@atoms/flex-element/FlexElement";
import { cx } from "@utils/cx";
import { normalizeHex, toColorInputValue } from "./hex";

export type TypeColorInput = {
  label: string;
  description?: string;
  value?: string;
  labelProps?: TypeFluidContainer;
  colorContainerProps?: TypeFluidContainer;
  inputContainerClassName?: string;
  onChange?: (value: string) => void;
  /** Show a hex text field next to the swatch (default true). */
  showHexInput?: boolean;
};

const ColorInput: FC<TypeColorInput & TypeFlexElement> = ({
  label,
  description,
  value = "#000000",
  labelProps,
  colorContainerProps,
  inputContainerClassName,
  onChange,
  showHexInput = true,
  ...props
}) => {
  const id = useId();
  const labelId = `${id}-label`;
  const colorValue = toColorInputValue(value);
  const [hexDraft, setHexDraft] = useState(value || "");

  useEffect(() => {
    setHexDraft(value || "");
  }, [value]);

  const handleChangeColor = (next: string) => {
    onChange?.(next);
  };

  const handleHexChange = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setHexDraft(raw);
    const hex = normalizeHex(raw);
    if (hex) onChange?.(hex);
  };

  return (
    <BaseInput
      dimensionX={"fill"}
      description={description}
      labelId={labelId}
      labelProps={{
        dimensionX: "hug",
        divider: true,
        prefix: {
          children: <Icon className={styles.icon} name="invertColors" />,
        },
        root: {
          dimensionX: "hug",
          children: (
            <Text className={styles.text} size="medium">
              {label}
            </Text>
          ),
        },
        ...labelProps,
      }}
      inputContainerProps={{ className: cx(styles.baseInput, inputContainerClassName) }}
      {...props}
    >
      <Color
        dimensionX={"fill"}
        value={colorValue}
        onChange={handleChangeColor}
        role="group"
        prefixProps={{
          children: (
            <input
              type="color"
              className={styles.swatch}
              value={colorValue}
              aria-labelledby={labelId}
              onChange={(e) => handleChangeColor(e.target.value)}
            />
          ),
        }}
        rootProps={
          showHexInput
            ? {
                dimensionX: "fill",
                children: (
                  <input
                    type="text"
                    className={cx(styles.hexInput, hexDraft !== "" && !normalizeHex(hexDraft) && styles.hexInvalid)}
                    value={hexDraft}
                    maxLength={7}
                    spellCheck={false}
                    aria-label={`${label} hex value`}
                    aria-invalid={hexDraft !== "" && !normalizeHex(hexDraft) ? true : undefined}
                    placeholder="#000000"
                    onChange={handleHexChange}
                    onBlur={() => setHexDraft(value || "")}
                  />
                ),
              }
            : undefined
        }
        {...colorContainerProps}
      />
    </BaseInput>
  );
};

export default memo(ColorInput);
