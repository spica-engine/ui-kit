import { FC, KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import {
  addDays,
  addMonths,
  clampDay,
  compareDays,
  dayKey,
  endOfMonth,
  endOfWeek,
  isSameDay,
  isSameMonth,
  isWithin,
  monthGrid,
  sampleWeekday,
  startOfDay,
  startOfMonth,
  startOfWeek,
  TypeWeekday,
  weekdayOrder,
} from "./calendarDates";
import styles from "./Calendar.module.scss";

export type TypeDateRange = { start: Date | null; end: Date | null };

type TypeCalendarBase = {
  /** First visible month (controlled). Any day of the month works. */
  month?: Date;
  /** First visible month when uncontrolled. Defaults to the selected date, else today. */
  defaultMonth?: Date;
  onMonthChange?: (month: Date) => void;
  minDate?: Date;
  maxDate?: Date;
  /** Extra rule for days that cannot be picked (weekends, holidays…). */
  isDateDisabled?: (date: Date) => boolean;
  /** 0 = Sunday (default) … 6 = Saturday. */
  weekStartsOn?: TypeWeekday;
  /** BCP 47 locale for month and weekday names. Defaults to the browser locale. */
  locale?: string;
  /** One month, or two side by side (they wrap when there is no room). */
  numberOfMonths?: 1 | 2;
  /** Show the days of the previous / next month (dimmed, not selectable). Defaults to true. */
  showOutsideDays?: boolean;
  /** "Today" for the marker; defaults to the current date. */
  today?: Date;
  /** Names of the navigation buttons (for translation). */
  labels?: { previousMonth?: string; nextMonth?: string };
  className?: string;
};

export type TypeCalendarSingle = TypeCalendarBase & {
  mode?: "single";
  value?: Date | null;
  defaultValue?: Date | null;
  onChange?: (value: Date | null) => void;
};

export type TypeCalendarRange = TypeCalendarBase & {
  mode: "range";
  value?: TypeDateRange;
  defaultValue?: TypeDateRange;
  onChange?: (value: TypeDateRange) => void;
};

export type TypeCalendarMultiple = TypeCalendarBase & {
  mode: "multiple";
  value?: Date[];
  defaultValue?: Date[];
  onChange?: (value: Date[]) => void;
};

export type TypeCalendar = TypeCalendarSingle | TypeCalendarRange | TypeCalendarMultiple;

type Selection = Date | null | TypeDateRange | Date[] | undefined;

const EMPTY_RANGE: TypeDateRange = { start: null, end: null };

/** First selected day, used to pick the initial month and focus target. */
const firstSelected = (mode: TypeCalendar["mode"], sel: Selection): Date | null => {
  if (!sel) return null;
  if (mode === "range") return (sel as TypeDateRange).start;
  if (mode === "multiple") return (sel as Date[])[0] ?? null;
  return sel as Date;
};

/**
 * A stand-alone month view (ARIA grid) for picking one date, a range or several dates.
 * Arrow keys move by day / week (following the visual direction in RTL), Home/End go to the
 * start / end of the week, PageUp/PageDown change the month (with Shift: the year), Enter or
 * Space selects.
 */
const Calendar: FC<TypeCalendar> = (props) => {
  const {
    mode = "single",
    month: monthProp,
    defaultMonth,
    onMonthChange,
    minDate,
    maxDate,
    isDateDisabled,
    weekStartsOn = 0,
    locale,
    numberOfMonths = 1,
    showOutsideDays = true,
    today: todayProp,
    labels,
    className,
  } = props;

  const [innerValue, setInnerValue] = useState<Selection>(props.defaultValue);
  const selection: Selection = props.value !== undefined ? props.value : innerValue;
  const today = startOfDay(todayProp ?? new Date());

  const [innerMonth, setInnerMonth] = useState(() =>
    startOfMonth(defaultMonth ?? monthProp ?? firstSelected(mode, selection) ?? today)
  );
  const firstMonth = startOfMonth(monthProp ?? innerMonth);
  const months = Array.from({ length: numberOfMonths }, (_, i) => addMonths(firstMonth, i));
  const lastMonth = months[months.length - 1];

  const [focusedDate, setFocusedDate] = useState<Date | null>(null);
  const [hoverDate, setHoverDate] = useState<Date | null>(null);
  const pendingFocus = useRef(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const fmt = useMemo(
    () => ({
      caption: new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }),
      day: new Intl.DateTimeFormat(locale, { day: "numeric" }),
      full: new Intl.DateTimeFormat(locale, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
      weekdayShort: new Intl.DateTimeFormat(locale, { weekday: "short" }),
      weekdayLong: new Intl.DateTimeFormat(locale, { weekday: "long" }),
    }),
    [locale]
  );

  const isVisible = (d: Date) =>
    compareDays(d, firstMonth) >= 0 && compareDays(d, endOfMonth(lastMonth)) <= 0;

  const isDisabled = (d: Date) => !isWithin(d, minDate, maxDate) || !!isDateDisabled?.(d);

  // The one day in the tab order: the focused day, else the selection, else today, else the 1st.
  const activeDate = (() => {
    if (focusedDate && isVisible(focusedDate)) return focusedDate;
    const selected = firstSelected(mode, selection);
    if (selected && isVisible(selected)) return startOfDay(selected);
    if (isVisible(today)) return today;
    return clampDay(firstMonth, minDate, maxDate);
  })();

  const setMonth = (next: Date) => {
    const m = startOfMonth(next);
    if (isSameMonth(m, firstMonth)) return;
    setInnerMonth(m);
    onMonthChange?.(m);
  };

  useEffect(() => {
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    const key = focusedDate ? dayKey(focusedDate) : "";
    rootRef.current?.querySelector<HTMLButtonElement>(`[data-day="${key}"]`)?.focus();
  });

  const moveFocus = (target: Date) => {
    const next = clampDay(target, minDate, maxDate);
    setFocusedDate(next);
    if (compareDays(next, firstMonth) < 0) setMonth(next);
    else if (compareDays(next, endOfMonth(lastMonth)) > 0)
      setMonth(addMonths(startOfMonth(next), -(numberOfMonths - 1)));
    pendingFocus.current = true;
  };

  const emit = (next: Selection) => {
    setInnerValue(next);
    (props.onChange as ((v: Selection) => void) | undefined)?.(next);
  };

  const range =
    mode === "range" ? ((selection as TypeDateRange | undefined) ?? EMPTY_RANGE) : EMPTY_RANGE;
  const multiple = mode === "multiple" ? ((selection as Date[] | undefined) ?? []) : [];

  const select = (d: Date) => {
    if (isDisabled(d)) return;
    setFocusedDate(d);
    if (mode === "single") emit(d);
    else if (mode === "multiple") {
      const exists = multiple.some((m) => isSameDay(m, d));
      emit(exists ? multiple.filter((m) => !isSameDay(m, d)) : [...multiple, d].sort(compareDays));
    } else {
      const { start, end } = range;
      if (!start || end) emit({ start: d, end: null });
      else emit(compareDays(d, start) < 0 ? { start: d, end: start } : { start, end: d });
    }
  };

  // Range preview while the end is still open: up to the hovered (or focused) day.
  const previewEdge =
    mode === "range" && range.start && !range.end ? (hoverDate ?? focusedDate) : null;
  const preview =
    previewEdge && range.start
      ? compareDays(previewEdge, range.start) < 0
        ? { start: previewEdge, end: range.start }
        : { start: range.start, end: previewEdge }
      : null;

  const isSelected = (d: Date) => {
    if (mode === "single") return isSameDay(selection as Date | null, d);
    if (mode === "multiple") return multiple.some((m) => isSameDay(m, d));
    if (range.start && range.end) return isWithin(d, range.start, range.end);
    return isSameDay(range.start, d);
  };

  const handleKeyDown = (d: Date) => (e: KeyboardEvent<HTMLButtonElement>) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const moves: Record<string, () => Date> = {
      ArrowLeft: () => addDays(d, rtl ? 1 : -1),
      ArrowRight: () => addDays(d, rtl ? -1 : 1),
      ArrowUp: () => addDays(d, -7),
      ArrowDown: () => addDays(d, 7),
      Home: () => startOfWeek(d, weekStartsOn),
      End: () => endOfWeek(d, weekStartsOn),
      PageUp: () => addMonths(d, e.shiftKey ? -12 : -1),
      PageDown: () => addMonths(d, e.shiftKey ? 12 : 1),
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    moveFocus(move());
  };

  const prevDisabled = !!minDate && compareDays(addDays(firstMonth, -1), minDate) < 0;
  const nextDisabled = !!maxDate && compareDays(addDays(endOfMonth(lastMonth), 1), maxDate) > 0;

  const weekdays = weekdayOrder(weekStartsOn).map((w) => ({
    short: fmt.weekdayShort.format(sampleWeekday(w)),
    long: fmt.weekdayLong.format(sampleWeekday(w)),
  }));

  const navButton = (direction: -1 | 1) => (
    <button
      type="button"
      className={styles.nav}
      aria-label={
        direction < 0
          ? (labels?.previousMonth ?? "Previous month")
          : (labels?.nextMonth ?? "Next month")
      }
      disabled={direction < 0 ? prevDisabled : nextDisabled}
      onClick={() => setMonth(addMonths(firstMonth, direction))}
    >
      <Icon
        name={direction < 0 ? "chevronLeft" : "chevronRight"}
        size={16}
        className={styles.navIcon}
      />
    </button>
  );

  return (
    <div
      ref={rootRef}
      className={cx(styles.calendar, className)}
      onMouseLeave={() => setHoverDate(null)}
    >
      {months.map((m, index) => {
        const caption = fmt.caption.format(m);
        return (
          <div key={dayKey(m)} className={styles.month}>
            <div className={styles.header}>
              {index === 0 ? navButton(-1) : <span className={styles.navSpacer} />}
              <div className={styles.caption} title={caption} aria-live="polite">
                {caption}
              </div>
              {index === months.length - 1 ? navButton(1) : <span className={styles.navSpacer} />}
            </div>
            <table role="grid" aria-label={caption} className={styles.grid}>
              <thead>
                <tr>
                  {weekdays.map((w) => (
                    <th key={w.long} scope="col" abbr={w.long} className={styles.weekday}>
                      {w.short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {monthGrid(m, weekStartsOn).map((week) => (
                  <tr key={dayKey(week[0])}>
                    {week.map((d) => {
                      const key = dayKey(d);
                      if (!isSameMonth(d, m)) {
                        return (
                          <td key={key} role="gridcell" className={styles.cell}>
                            {showOutsideDays && (
                              <span className={cx(styles.day, styles.outside)} aria-hidden="true">
                                {fmt.day.format(d)}
                              </span>
                            )}
                          </td>
                        );
                      }
                      const selected = isSelected(d);
                      const disabled = isDisabled(d);
                      const isStart = mode === "range" && isSameDay(range.start, d);
                      const isEnd = mode === "range" && isSameDay(range.end, d);
                      const inRange = mode === "range" && !!range.start && !!range.end && selected;
                      const inPreview = !!preview && isWithin(d, preview.start, preview.end);
                      const isToday = isSameDay(d, today);
                      return (
                        <td
                          key={key}
                          role="gridcell"
                          aria-selected={selected}
                          className={cx(
                            styles.cell,
                            inRange && styles.inRange,
                            inPreview && styles.inPreview,
                            (isStart || (preview && isSameDay(preview.start, d))) &&
                              styles.rangeStart,
                            (isEnd || (preview && isSameDay(preview.end, d))) && styles.rangeEnd
                          )}
                        >
                          <button
                            type="button"
                            data-day={key}
                            tabIndex={isSameDay(d, activeDate) ? 0 : -1}
                            className={cx(
                              styles.day,
                              (mode !== "range" ? selected : isStart || isEnd) && styles.selected,
                              isToday && styles.today,
                              disabled && styles.disabled
                            )}
                            aria-label={fmt.full.format(d)}
                            aria-current={isToday ? "date" : undefined}
                            aria-disabled={disabled || undefined}
                            onClick={() => select(d)}
                            onFocus={() => setFocusedDate(d)}
                            onMouseEnter={() => setHoverDate(d)}
                            onKeyDown={handleKeyDown(d)}
                          >
                            {fmt.day.format(d)}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
};

export default Calendar;
