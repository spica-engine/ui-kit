import Icon from "@atoms/icon/Icon";
import Input, { TypeInput } from "components/atoms/input/Input";
import React, { FC, memo, useState, useRef, useId } from "react";
import styles from "./String.module.scss";
import Select, { TypeSelectRef } from "@molecules/select/Select";
import { TypeFlexElement } from "@atoms/flex-element/FlexElement";
import { TypeFluidContainer } from "@atoms/fluid-container/FluidContainer";
import { IconName } from "@utils/iconList";
import { useOnClickOutside } from "custom-hooks/useOnClickOutside";
import { cx } from "@utils/cx";
import InputRow, { hasValue } from "../shared/InputRow";

export type TypeStringInput = {
  label?: string;
  description?: string;
  value?: string;
  options?: string[];
  onChange?: (value: string) => void;
  inputProps?: TypeInput;
  selectProps?: TypeFluidContainer;
  inputContainerClassName?: string;
  iconName?: IconName;
  /** Show the small type badge next to the label (hidden by default). */
  showTypeBadge?: boolean;
};

const StringInput: FC<TypeStringInput & TypeFlexElement> = ({
  label,
  description,
  value,
  options,
  onChange,
  selectProps,
  inputProps,
  inputContainerClassName,
  iconName = "formatQuoteClose",
  showTypeBadge = false,
  ...props
}) => {
  const id = useId();
  const inputId = inputProps?.id ?? `${id}-input`;
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  const selectRef = useRef<TypeSelectRef>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropDownRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFocused, setIsFocused] = useState(false);

  const handleFocusChange = (focused: boolean) => {
    selectRef?.current?.toggleDropdown(focused);
    setIsFocused(focused);
    if (focused && !options) {
      inputRef.current?.focus();
    }
  };

  useOnClickOutside({
    targetElements: [containerRef, dropDownRef],
    onClickOutside: () => handleFocusChange(false),
  });

  return (
    <InputRow
      rootRef={containerRef}
      className={cx(styles.field, props.className)}
      style={props.style}
      label={label}
      icon={iconName}
      htmlFor={options ? undefined : inputId}
      labelId={labelId}
      filled={hasValue(value)}
      focused={isFocused}
      description={description}
      descriptionId={descriptionId}
      suffix={showTypeBadge ? <span className={styles.fieldType}>string</span> : undefined}
      rowClassName={inputContainerClassName}
      onRowClick={() => handleFocusChange(true)}
    >
      {options ? (
        <Select
          selectRef={selectRef}
          externalDropdownRef={dropDownRef}
          disableClick
          options={options}
          value={value}
          placeholder=""
          onChange={(val) => {
            onChange?.(val as string);
            setIsFocused(false);
          }}
          {...(label ? { "aria-labelledby": labelId } : {})}
          {...selectProps}
          className={cx(styles.select, selectProps?.className)}
        />
      ) : (
        <Input
          ref={inputRef}
          id={inputId}
          aria-describedby={description ? descriptionId : undefined}
          value={value}
          placeholder={label ? `Enter ${label}` : undefined}
          onChange={(e) => onChange?.(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          {...inputProps}
          className={cx(styles.input, inputProps?.className)}
        />
      )}
    </InputRow>
  );
};

export default memo(StringInput);
