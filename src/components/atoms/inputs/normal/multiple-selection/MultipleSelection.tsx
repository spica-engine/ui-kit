import BaseInput from "@atoms/base-input/BaseInput";
import Icon from "@atoms/icon/Icon";
import Text from "@atoms/text/Text";
import React, { memo, useRef, useState } from "react";
import styles from "./MultipleSelection.module.scss";
import Select, { TypeSelectRef } from "@molecules/select/Select";
import { TypeFlexElement } from "@atoms/flex-element/FlexElement";
import { TypeFluidContainer } from "@atoms/fluid-container/FluidContainer";
import { cx } from "@utils/cx";

export type TypeMultipleSelectionInput<T = string | number> = {
  label: string;
  description?: string;
  value?: T[];
  options?: T[];
  onChange?: (value: T[]) => void;
  selectProps?: TypeFluidContainer;
  inputContainerClassName?: string;
} & TypeFlexElement;

const MultipleSelectionInput = <T extends string | number>({
  label,
  description,
  value = [],
  options,
  onChange,
  selectProps,
  inputContainerClassName,
  ...props
}: TypeMultipleSelectionInput<T>) => {
  const selectRef = useRef<TypeSelectRef>(null);

  const [forceFocus, setForceFocus] = useState(false);
  const dropDownRef = useRef<HTMLDivElement>(null);

  const handleOnFocusChange = (isFocused: boolean) => {
    selectRef?.current?.toggleDropdown(isFocused);
    setForceFocus(isFocused);
  };

  return (
    <BaseInput
      dimensionX={"fill"}
      description={description}
      dropDownRef={dropDownRef}
      forceFocus={forceFocus}
      onFocusChange={(isFocused) => handleOnFocusChange(isFocused)}
      labelProps={{
        dimensionX: "hug",
        divider: true,
        prefix: {
          children: <Icon className={styles.icon} name="formatListChecks" />,
        },
        root: {
          dimensionX: "hug",
          children: (
            <Text className={styles.text} size="medium">
              {label}
            </Text>
          ),
        },
      }}
      inputContainerProps={{ className: cx(styles.baseInput, inputContainerClassName) }}
      {...props}
    >
      <Select
        selectRef={selectRef}
        externalDropdownRef={dropDownRef}
        disableClick
        options={options || []}
        value={value}
        placeholder=""
        aria-label={label}
        multiple={true}
        onChange={(value) => {
          onChange?.(value as T[]);
        }}
        {...selectProps}
        className={cx(styles.select, selectProps?.className)}
      />
    </BaseInput>
  );
};

export default memo(MultipleSelectionInput);
