import React, {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import Popover from "@atoms/popover/Popover";
import Icon from "@atoms/icon/Icon";
import { cx } from "@utils/cx";
import styles from "./DatePicker.module.scss";
import {
  DATE_FORMAT,
  DATE_TIME_FORMAT,
  addDays,
  addMonths,
  formatDate,
  isSameDay,
  monthGrid,
  toDate,
  withTime,
} from "./dateFormat";

export type DatePickerOptions = {
  /** Show hour, minute and second fields; the value is then committed with OK. */
  showTime?: boolean;
  /** Display and output format. Tokens: YYYY MM DD HH mm ss. */
  format?: string;
  placeholder?: string;
  /** Show a clear button while there is a value. Default true. */
  allowClear?: boolean;
  /** Icon at the end of the field; pass null to hide it. */
  suffixIcon?: ReactNode;
  /** Controlled open state of the calendar. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  autoFocus?: boolean;
  disabled?: boolean;
  className?: string;
  popupClassName?: string;
  id?: string;
  "aria-label"?: string;
  /** Called when a value is committed (OK, Now, or a day without time). */
  onOk?: (value: Date | null) => void;
};

/** @deprecated Use DatePickerOptions. Kept so existing imports keep compiling. */
export type AntDatePickerSharedProps = DatePickerOptions;

export type DatePickerProps = {
  value: Date | string | null | undefined;
  /** Receives the picked value formatted with `format`, or null when cleared. */
  onChange?: (value: string | string[] | null) => void;
  /** Custom rendering for a stored string that isn't a valid date. */
  renderLabel?: (label: string) => ReactNode;
} & DatePickerOptions;

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const monthTitle = (date: Date) =>
  date.toLocaleString("en-US", { month: "long", year: "numeric" });

const dayLabel = (date: Date) =>
  date.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

type TimePart = "hours" | "minutes" | "seconds";
const TIME_PARTS: { part: TimePart; label: string; short: string; max: number }[] = [
  { part: "hours", label: "Hours", short: "HH", max: 23 },
  { part: "minutes", label: "Minutes", short: "mm", max: 59 },
  { part: "seconds", label: "Seconds", short: "ss", max: 59 },
];

const readPart = (date: Date | null, part: TimePart) =>
  !date ? 0 : part === "hours" ? date.getHours() : part === "minutes" ? date.getMinutes() : date.getSeconds();

/**
 * Date (and optional time) picker built on ui-kit's own Popover: a field that shows the
 * value, and a calendar with month/year navigation, keyboard support and HH:mm:ss fields.
 */
const DatePicker = ({
  value,
  onChange,
  renderLabel,
  showTime = false,
  format,
  placeholder = "Select date",
  allowClear = true,
  suffixIcon,
  open: openProp,
  onOpenChange,
  autoFocus,
  disabled = false,
  className,
  popupClassName,
  id,
  "aria-label": ariaLabel,
  onOk,
}: DatePickerProps) => {
  const outputFormat = format || (showTime ? DATE_TIME_FORMAT : DATE_FORMAT);
  const selected = useMemo(() => toDate(value, outputFormat), [value, outputFormat]);
  const invalidText = !selected && typeof value === "string" && value !== "" ? value : null;

  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = openProp ?? internalOpen;
  const [viewMonth, setViewMonth] = useState<Date>(() => selected ?? startOfToday());
  const [focusedDay, setFocusedDay] = useState<Date>(() => selected ?? startOfToday());
  const [draft, setDraft] = useState<Date | null>(selected);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const gridRef = useRef<HTMLTableElement>(null);
  const titleId = `${useId().replace(/:/g, "")}-title`;

  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setInternalOpen(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange]
  );

  // Every time the calendar opens, start from the stored value.
  useEffect(() => {
    if (!isOpen) return;
    const start = selected ?? startOfToday();
    setDraft(selected);
    setViewMonth(start);
    setFocusedDay(start);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (autoFocus) triggerRef.current?.focus();
  }, [autoFocus]);

  // Keep keyboard focus on the focused day while the calendar is open.
  useEffect(() => {
    if (!isOpen) return;
    const frame = requestAnimationFrame(() => {
      gridRef.current?.querySelector<HTMLButtonElement>("button[data-focused='true']")?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [isOpen, focusedDay]);

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, [setOpen]);

  const commit = useCallback(
    (next: Date | null) => {
      onChange?.(next ? formatDate(next, outputFormat) : null);
      onOk?.(next);
      close();
    },
    [onChange, onOk, outputFormat, close]
  );

  const pickDay = (day: Date) => {
    setFocusedDay(day);
    if (!showTime) {
      commit(day);
      return;
    }
    setDraft(withTime(day, draft ?? selected));
  };

  const setTimePart = (part: TimePart, raw: string) => {
    const max = TIME_PARTS.find((p) => p.part === part)!.max;
    const n = Math.min(max, Math.max(0, Math.trunc(Number(raw) || 0)));
    const next = new Date(draft ?? withTime(focusedDay, null));
    if (part === "hours") next.setHours(n);
    if (part === "minutes") next.setMinutes(n);
    if (part === "seconds") next.setSeconds(n);
    setDraft(next);
  };

  const moveFocus = (next: Date) => {
    setFocusedDay(next);
    if (next.getMonth() !== viewMonth.getMonth() || next.getFullYear() !== viewMonth.getFullYear()) {
      setViewMonth(next);
    }
  };

  const handleGridKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
    const keyMoves: Record<string, () => Date> = {
      ArrowLeft: () => addDays(focusedDay, -1),
      ArrowRight: () => addDays(focusedDay, 1),
      ArrowUp: () => addDays(focusedDay, -7),
      ArrowDown: () => addDays(focusedDay, 7),
      Home: () => addDays(focusedDay, -focusedDay.getDay()),
      End: () => addDays(focusedDay, 6 - focusedDay.getDay()),
      PageUp: () => addMonths(focusedDay, event.shiftKey ? -12 : -1),
      PageDown: () => addMonths(focusedDay, event.shiftKey ? 12 : 1),
    };
    if (keyMoves[event.key]) {
      event.preventDefault();
      moveFocus(keyMoves[event.key]());
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      pickDay(focusedDay);
    }
  };

  const shiftView = (months: number) => {
    setViewMonth(addMonths(viewMonth, months));
    setFocusedDay(addMonths(focusedDay, months));
  };

  const days = useMemo(() => monthGrid(viewMonth), [viewMonth]);
  const today = startOfToday();
  const shownDay = showTime ? draft : selected;

  const displayText = selected ? formatDate(selected, outputFormat) : "";
  // A custom `renderLabel` brings its own clear control for non-date strings.
  const showClear = allowClear && !disabled && !!(selected || (invalidText && !renderLabel));

  const trigger = (
    <div className={cx(styles.field, disabled && styles.disabled, className)}>
      {invalidText && renderLabel ? (
        <div className={styles.customLabel} onClick={() => !disabled && setOpen(true)}>
          {renderLabel(invalidText)}
        </div>
      ) : (
        <button
          ref={triggerRef}
          id={id}
          type="button"
          className={styles.trigger}
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          // The accessible name must contain the visible text (WCAG 2.5.3).
          aria-label={ariaLabel ? `${ariaLabel}: ${displayText || invalidText || placeholder}` : undefined}
          onClick={(e) => {
            e.stopPropagation();
            setOpen(!isOpen);
          }}
        >
          <span className={cx(styles.value, !displayText && !invalidText && styles.placeholder)}>
            {displayText || invalidText || placeholder}
          </span>
        </button>
      )}
      {showClear && (
        <button
          type="button"
          className={styles.clear}
          aria-label="Clear date"
          onClick={(e) => {
            e.stopPropagation();
            onChange?.(null);
          }}
        >
          <Icon name="close" size={12} />
        </button>
      )}
      {suffixIcon !== null && (
        <span className={styles.suffix} aria-hidden="true">
          {suffixIcon ?? <Icon name="calendarBlank" size={14} />}
        </span>
      )}
    </div>
  );

  const panel = (
    <div
      className={cx(styles.panel, popupClassName)}
      role="dialog"
      aria-labelledby={titleId}
      onClick={(e) => e.stopPropagation()}
    >
      <div className={styles.header}>
        <button type="button" className={styles.navButton} onClick={() => shiftView(-12)} aria-label="Previous year">
          <Icon name="chevronLeft" size={12} />
          <Icon name="chevronLeft" size={12} className={styles.doubleChevron} />
        </button>
        <button type="button" className={styles.navButton} onClick={() => shiftView(-1)} aria-label="Previous month">
          <Icon name="chevronLeft" size={14} />
        </button>
        <span id={titleId} className={styles.title} aria-live="polite">
          {monthTitle(viewMonth)}
        </span>
        <button type="button" className={styles.navButton} onClick={() => shiftView(1)} aria-label="Next month">
          <Icon name="chevronRight" size={14} />
        </button>
        <button type="button" className={styles.navButton} onClick={() => shiftView(12)} aria-label="Next year">
          <Icon name="chevronRight" size={12} />
          <Icon name="chevronRight" size={12} className={styles.doubleChevron} />
        </button>
      </div>

      <table
        ref={gridRef}
        className={styles.grid}
        role="grid"
        aria-labelledby={titleId}
        onKeyDown={handleGridKeyDown}
      >
        <thead>
          <tr>
            {WEEKDAYS.map((d, i) => (
              <th key={d} scope="col" abbr={WEEKDAY_NAMES[i]} className={styles.weekday}>
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 6 }, (_, week) => (
            <tr key={week}>
              {days.slice(week * 7, week * 7 + 7).map((day) => {
                const outside = day.getMonth() !== viewMonth.getMonth();
                const isSelected = isSameDay(day, shownDay);
                const isFocused = isSameDay(day, focusedDay);
                const isToday = isSameDay(day, today);
                return (
                  <td key={day.toISOString()} role="gridcell" aria-selected={isSelected}>
                    <button
                      type="button"
                      tabIndex={isFocused ? 0 : -1}
                      data-focused={isFocused ? "true" : undefined}
                      aria-label={dayLabel(day)}
                      aria-current={isToday ? "date" : undefined}
                      className={cx(
                        styles.day,
                        outside && styles.outside,
                        isToday && styles.today,
                        isSelected && styles.selected
                      )}
                      onClick={() => pickDay(day)}
                    >
                      {day.getDate()}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      {showTime && (
        <div className={styles.time} role="group" aria-label="Time">
          <Icon name="clockOutline" size={14} className={styles.timeIcon} />
          {TIME_PARTS.map(({ part, label, short, max }, index) => (
            <React.Fragment key={part}>
              {index > 0 && (
                <span className={styles.timeSeparator} aria-hidden="true">
                  :
                </span>
              )}
              <label className={styles.timeField}>
                <span className={styles.timeLabel}>{short}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={max}
                  aria-label={label}
                  className={styles.timeInput}
                  value={String(readPart(draft, part)).padStart(2, "0")}
                  onChange={(e) => setTimePart(part, e.target.value)}
                  onFocus={(e) => e.target.select()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && draft) {
                      e.preventDefault();
                      commit(draft);
                    }
                  }}
                />
              </label>
            </React.Fragment>
          ))}
        </div>
      )}

      <div className={styles.footer}>
        <button
          type="button"
          className={styles.linkButton}
          onClick={() => commit(showTime ? new Date() : startOfToday())}
        >
          {showTime ? "Now" : "Today"}
        </button>
        <div className={styles.footerActions}>
          {allowClear && !!(selected || draft) && (
            <button type="button" className={styles.secondaryButton} onClick={() => commit(null)}>
              Clear
            </button>
          )}
          {showTime && (
            <button
              type="button"
              className={styles.primaryButton}
              disabled={!draft}
              onClick={() => draft && commit(draft)}
            >
              OK
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <Popover
      open={isOpen}
      placement="bottomStart"
      content={panel}
      onClose={() => setOpen(false)}
      containerProps={{ dimensionX: "fill", className: styles.container }}
      contentProps={{ className: styles.popover }}
    >
      {trigger}
    </Popover>
  );
};

export default DatePicker;
