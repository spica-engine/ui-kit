import { TypeFlexElement } from "@atoms/flex-element/FlexElement";
import Icon from "@atoms/icon/Icon";
import Input, { TypeInput } from "@atoms/input/Input";
import Select, { TypeSelectRef, TypeValue } from "@molecules/select/Select";
import { ChangeEvent, FC, memo, useId, useRef, useState } from "react";
import styles from "./Number.module.scss";
import { TypeFluidContainer } from "@atoms/fluid-container/FluidContainer";
import { IconName } from "@utils/iconList";
import { useOnClickOutside } from "custom-hooks/useOnClickOutside";
import { cx } from "@utils/cx";
import InputRow, { hasValue } from "../shared/InputRow";

export type TypeNumberInput = {
  label?: string;
  description?: string;
  value?: number;
  options?: number[];
  onChange?: (value: number | undefined) => void;
  inputProps?: TypeInput;
  selectProps?: TypeFluidContainer;
  inputContainerClassName?: string;
  iconName?: IconName;
  /** Show the small type badge next to the label (hidden by default). */
  showTypeBadge?: boolean;
};

const NumberInput: FC<TypeNumberInput & TypeFlexElement> = ({
  label,
  description,
  value,
  options,
  onChange,
  selectProps,
  inputProps,
  inputContainerClassName,
  iconName = "numericBox",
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

  const handleSelectChange = (val: TypeValue) => {
    onChange?.(val as number);
    setIsFocused(false);
  };

  const handleTypedChange = (e: ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    onChange?.(v === "" ? undefined : Number(v));
  };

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
      suffix={showTypeBadge ? <span className={styles.fieldType}>number</span> : undefined}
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
          onChange={handleSelectChange}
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
          type="number"
          placeholder={label ? `Enter ${label}` : undefined}
          onChange={handleTypedChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          {...inputProps}
          className={cx(styles.input, inputProps?.className)}
        />
      )}
    </InputRow>
  );
};

export default memo(NumberInput);
