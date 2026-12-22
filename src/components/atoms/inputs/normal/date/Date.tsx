import React, { memo } from "react";
import Icon from "@atoms/icon/Icon";
import styles from "./Date.module.scss";
import BaseInput from "@atoms/base-input/BaseInput";
import Text from "@atoms/text/Text";
import DatePicker, { DatePickerOptions } from "@atoms/date-picker/DatePicker";
import { DATE_FORMAT, DATE_TIME_FORMAT, toDate } from "@atoms/date-picker/dateFormat";
import { cx } from "@utils/cx";

type DateRangePickerProps = {
  label?: string;
  description?: string;
  /** Receives the picked Date, or `null` when the value is cleared. */
  onChange?: (value: Date | null) => void;
  value?: Date | string | null;
  placeholder?: string;
  inputContainerClassName?: string;
  datePickerProps?: DatePickerOptions;
};

const DateInput: React.FC<DateRangePickerProps> = ({
  label,
  description,
  onChange,
  value,
  placeholder = "",
  inputContainerClassName,
  datePickerProps,
}) => {
  const handleOnChange = (dateString: string | string[] | null) => {
    const raw = Array.isArray(dateString) ? dateString[0] : dateString;
    // Clearing must emit null, never `new Date("")` (Invalid Date).
    if (raw === null || raw === undefined || raw === "") {
      onChange?.(null);
      return;
    }
    const format =
      datePickerProps?.format || (datePickerProps?.showTime ? DATE_TIME_FORMAT : DATE_FORMAT);
    onChange?.(toDate(raw, format));
  };

  return (
    <BaseInput
      dimensionX="fill"
      alignment="leftCenter"
      description={description}
      labelProps={{
        prefix: { children: <Icon name="calendarBlank" /> },
        root: { children: <Text className={styles.text}>{label}</Text> },
      }}
      inputContainerProps={{
        dimensionX: "fill",
        alignment: "leftCenter",
        className: cx(inputContainerClassName, styles.dateInput),
      }}
    >
      <DatePicker
        placeholder={placeholder || (label ? `Enter ${label}` : "")}
        aria-label={label || placeholder || "Date"}
        suffixIcon={null}
        onChange={handleOnChange}
        value={value}
        renderLabel={(v) => (
          <div className={styles.stringValueWrapper}>
            <span className={styles.stringValue}>{v}</span>
            <div className={styles.iconGroup}>
              <button
                type="button"
                aria-label="Clear date"
                className={styles.clearButton}
                onClick={(e) => {
                  e.stopPropagation();
                  handleOnChange("");
                }}
              >
                <Icon name="close" size={12} className={styles.clearIcon} />
              </button>
            </div>
          </div>
        )}
        {...datePickerProps}
      />
    </BaseInput>
  );
};

export default memo(DateInput);
