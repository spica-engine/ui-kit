import React from "react";
import DatePicker from "@atoms/date-picker/DatePicker";
import { DATE_FORMAT, toDate } from "@atoms/date-picker/dateFormat";
import FluidContainer, { TypeFluidContainer } from "@atoms/fluid-container/FluidContainer";
import styles from "./Date.module.scss";
import Button from "@atoms/button/Button";
import Icon from "@atoms/icon/Icon";
import { cx } from "@utils/cx";

type DateInputProps = {
  onChange?: (value: Date) => void;
  value?: Date | string | null;
  placeholder?: string;
  onClear?: () => void;
  datePickerClassName?: string;
  /** Accessible name of the clear button. */
  clearButtonAriaLabel?: string;
} & TypeFluidContainer;

const DateMinimizedInput = ({
  onChange,
  value,
  placeholder = "",
  onClear,
  datePickerClassName,
  clearButtonAriaLabel = "Clear date",
  ...props
}: DateInputProps) => {
  const handleOnChange = (dateString: string | string[] | null) => {
    // Never emit `new Date("")` / `new Date(null)` (Invalid Date / epoch): treat as a clear.
    if (!dateString || (Array.isArray(dateString) && !dateString.length)) {
      onClear?.();
      return;
    }
    const date = toDate(Array.isArray(dateString) ? dateString[0] : dateString, DATE_FORMAT);
    if (date) onChange?.(date);
  };

  return (
    <FluidContainer
      mode="fill"
      dimensionX="fill"
      gap={10}
      {...props}
      className={cx(styles.minimizedDatePicker, props.className)}
      root={{
        alignment: "leftCenter",
        children: (
          <DatePicker
            onChange={handleOnChange}
            value={value}
            placeholder={placeholder}
            suffixIcon={null}
            allowClear={false}
            className={datePickerClassName}
          />
        ),
        ...props.root,
      }}
      suffix={{
        ...props.suffix,
        children: (
          <Button
            variant="text"
            className={styles.clearButton}
            keepWidth={false}
            onClick={onClear}
            aria-label={clearButtonAriaLabel}
            type="button"
          >
            <Icon name="close" />
          </Button>
        ),
      }}
    />
  );
};

export default DateMinimizedInput;
