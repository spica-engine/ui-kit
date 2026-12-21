import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import Calendar from "./Calendar";
import {
  addMonths,
  clampDay,
  endOfWeek,
  isWithin,
  monthGrid,
  startOfWeek,
  weekdayOrder,
} from "./calendarDates";

// A fixed "today" keeps the stories stable: Saturday 14 March 2026.
const TODAY = new Date(2026, 2, 14);
const onChange = fn();
const onMonthChange = fn();

const day = (canvas: ReturnType<typeof within>, name: string) =>
  canvas.getByRole("button", { name });

const meta = {
  title: "Organisms/Calendar",
  component: Calendar,
  args: { today: TODAY, locale: "en-US", onChange, onMonthChange },
} satisfies Meta<typeof Calendar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    onChange.mockClear();
    const canvas = within(canvasElement);
    const grid = canvas.getByRole("grid", { name: "March 2026" });
    await expect(within(grid).getAllByRole("columnheader")[0]).toHaveTextContent("Sun");
    const today = day(canvas, "Saturday, March 14, 2026");
    await expect(today).toHaveAttribute("aria-current", "date");
    // Roving focus: only one day is in the tab order.
    await expect(today).toHaveAttribute("tabindex", "0");
    await expect(grid.querySelectorAll('button[tabindex="0"]')).toHaveLength(1);

    today.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(day(canvas, "Sunday, March 15, 2026")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(day(canvas, "Sunday, March 22, 2026")).toHaveFocus();
    await userEvent.keyboard("{End}");
    await expect(day(canvas, "Saturday, March 28, 2026")).toHaveFocus();
    await userEvent.keyboard("{Home}{ArrowUp}");
    await expect(day(canvas, "Sunday, March 15, 2026")).toHaveFocus();

    // PageDown changes the month (focus follows); Shift+PageUp goes back a year.
    await userEvent.keyboard("{PageDown}");
    await expect(canvas.getByRole("grid", { name: "April 2026" })).toBeVisible();
    await expect(day(canvas, "Wednesday, April 15, 2026")).toHaveFocus();
    await expect(onMonthChange).toHaveBeenLastCalledWith(new Date(2026, 3, 1));
    await userEvent.keyboard("{Shift>}{PageUp}{/Shift}");
    await expect(day(canvas, "Tuesday, April 15, 2025")).toHaveFocus();

    await userEvent.keyboard("{Enter}");
    await expect(onChange).toHaveBeenLastCalledWith(new Date(2025, 3, 15));
    await expect(day(canvas, "Tuesday, April 15, 2025").closest("td")).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await userEvent.keyboard("{ArrowRight}[Space]");
    await expect(onChange).toHaveBeenLastCalledWith(new Date(2025, 3, 16));
  },
};

export const MonthButtons: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Next month" }));
    await expect(canvas.getByRole("grid", { name: "April 2026" })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Previous month" }));
    await userEvent.click(canvas.getByRole("button", { name: "Previous month" }));
    await expect(canvas.getByRole("grid", { name: "February 2026" })).toBeVisible();
  },
};

export const Selected: Story = { args: { defaultValue: new Date(2026, 4, 20) } };

/** Range: hover previews the band; a second click before the start flips the order. */
export const Range: Story = {
  args: { mode: "range" },
  play: async ({ canvasElement }) => {
    onChange.mockClear();
    const canvas = within(canvasElement);
    await userEvent.click(day(canvas, "Tuesday, March 10, 2026"));
    await expect(onChange).toHaveBeenLastCalledWith({ start: new Date(2026, 2, 10), end: null });
    await userEvent.hover(day(canvas, "Friday, March 13, 2026"));
    await expect(day(canvas, "Thursday, March 12, 2026").closest("td")?.className).toMatch(
      /inPreview/
    );
    await userEvent.click(day(canvas, "Friday, March 13, 2026"));
    await expect(onChange).toHaveBeenLastCalledWith({
      start: new Date(2026, 2, 10),
      end: new Date(2026, 2, 13),
    });
    const selected = canvasElement.querySelectorAll('td[aria-selected="true"]');
    await expect(selected).toHaveLength(4);

    await userEvent.click(day(canvas, "Friday, March 20, 2026"));
    await userEvent.click(day(canvas, "Sunday, March 15, 2026"));
    await expect(onChange).toHaveBeenLastCalledWith({
      start: new Date(2026, 2, 15),
      end: new Date(2026, 2, 20),
    });
  },
};

export const Multiple: Story = {
  args: { mode: "multiple" },
  play: async ({ canvasElement }) => {
    onChange.mockClear();
    const canvas = within(canvasElement);
    await userEvent.click(day(canvas, "Thursday, March 5, 2026"));
    await userEvent.click(day(canvas, "Tuesday, March 3, 2026"));
    await expect(onChange).toHaveBeenLastCalledWith([new Date(2026, 2, 3), new Date(2026, 2, 5)]);
    await userEvent.click(day(canvas, "Thursday, March 5, 2026"));
    await expect(onChange).toHaveBeenLastCalledWith([new Date(2026, 2, 3)]);
  },
};

/** Days outside min/max and weekends cannot be picked; focus stays within the bounds. */
export const Bounds: Story = {
  args: {
    minDate: new Date(2026, 2, 5),
    maxDate: new Date(2026, 2, 25),
    isDateDisabled: (d: Date) => d.getDay() === 0 || d.getDay() === 6,
  },
  play: async ({ canvasElement }) => {
    onChange.mockClear();
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Previous month" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Next month" })).toBeDisabled();
    const before = day(canvas, "Wednesday, March 4, 2026");
    await expect(before).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(before);
    await userEvent.click(day(canvas, "Sunday, March 8, 2026"));
    await expect(onChange).not.toHaveBeenCalled();

    day(canvas, "Thursday, March 5, 2026").focus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(day(canvas, "Thursday, March 5, 2026")).toHaveFocus();
    await userEvent.keyboard("{PageDown}");
    await expect(day(canvas, "Wednesday, March 25, 2026")).toHaveFocus();
  },
};

export const WeekStartsMonday: Story = {
  args: { weekStartsOn: 1 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const headers = canvas.getAllByRole("columnheader");
    await expect(headers[0]).toHaveTextContent("Mon");
    await expect(headers[0]).toHaveAttribute("abbr", "Monday");
    day(canvas, "Saturday, March 14, 2026").focus();
    await userEvent.keyboard("{Home}");
    await expect(day(canvas, "Monday, March 9, 2026")).toHaveFocus();
  },
};

export const Locale: Story = {
  args: { locale: "de-DE", weekStartsOn: 1 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("grid", { name: "März 2026" })).toBeVisible();
    await expect(day(canvas, "Samstag, 14. März 2026")).toBeVisible();
  },
};

/** Two months side by side; arrow keys cross into the second month without scrolling the view. */
export const TwoMonths: Story = {
  args: { numberOfMonths: 2, mode: "range" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("grid", { name: "March 2026" })).toBeVisible();
    await expect(canvas.getByRole("grid", { name: "April 2026" })).toBeVisible();
    await expect(canvas.getAllByRole("button", { name: /month/ })).toHaveLength(2);
    day(canvas, "Tuesday, March 31, 2026").focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(day(canvas, "Tuesday, April 7, 2026")).toHaveFocus();
    await expect(canvas.getByRole("grid", { name: "March 2026" })).toBeVisible();
    await userEvent.keyboard("{PageDown}");
    await expect(canvas.getByRole("grid", { name: "May 2026" })).toBeVisible();
    await expect(day(canvas, "Thursday, May 7, 2026")).toHaveFocus();
  },
};

export const HiddenOutsideDays: Story = { args: { showOutsideDays: false } };

export const DarkTheme: Story = {
  globals: { theme: "dark" },
  args: {
    mode: "range",
    defaultValue: { start: new Date(2026, 2, 9), end: new Date(2026, 2, 17) },
  },
};

export const Compact: Story = { globals: { density: "compact" }, args: { numberOfMonths: 2 } };

/** RTL: the layout mirrors, chevrons flip and ArrowLeft moves to the next day. */
export const RTL: Story = {
  globals: { direction: "rtl" },
  args: { locale: "ar-EG" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const prev = canvas.getByRole("button", { name: "Previous month" });
    await expect(getComputedStyle(prev.querySelector("svg")!).transform).toBe(
      "matrix(-1, 0, 0, 1, 0, 0)"
    );
    const focused = canvasElement.querySelector<HTMLButtonElement>('button[tabindex="0"]')!;
    focused.focus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(canvasElement.querySelector('[data-day="2026-03-15"]')).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    await expect(canvasElement.querySelector('[data-day="2026-03-13"]')).toHaveFocus();
  },
};

/** Unit checks of the date helpers. */
export const DateHelperCases: Story = {
  play: async () => {
    await expect(addMonths(new Date(2026, 0, 31), 1)).toEqual(new Date(2026, 1, 28));
    await expect(addMonths(new Date(2024, 0, 31), 1)).toEqual(new Date(2024, 1, 29));
    await expect(addMonths(new Date(2026, 2, 15), -12)).toEqual(new Date(2025, 2, 15));
    await expect(startOfWeek(new Date(2026, 2, 14), 1)).toEqual(new Date(2026, 2, 9));
    await expect(startOfWeek(new Date(2026, 2, 15), 1)).toEqual(new Date(2026, 2, 9));
    await expect(endOfWeek(new Date(2026, 2, 14), 0)).toEqual(new Date(2026, 2, 14));
    await expect(weekdayOrder(6)).toEqual([6, 0, 1, 2, 3, 4, 5]);
    const grid = monthGrid(new Date(2026, 1, 1), 0);
    await expect(grid).toHaveLength(6);
    await expect(grid[0][0]).toEqual(new Date(2026, 1, 1)); // Feb 2026 starts on a Sunday
    await expect(grid[5][6]).toEqual(new Date(2026, 2, 14));
    await expect(
      isWithin(new Date(2026, 2, 5, 18), new Date(2026, 2, 5), new Date(2026, 2, 5))
    ).toBe(true);
    await expect(clampDay(new Date(2026, 0, 1), new Date(2026, 2, 1))).toEqual(
      new Date(2026, 2, 1)
    );
  },
};
