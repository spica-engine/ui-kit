import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, within, waitFor } from "storybook/test";
import DatePicker from "./DatePicker";

/**
 * ui-kit's own date and time picker (no third-party UI). `value` accepts a Date, an ISO
 * string, a string in `format`, or null; `onChange` receives the **formatted string** (or
 * null when cleared). A stored string that isn't a date is shown as is (or via `renderLabel`).
 *
 * Keyboard: arrows move by day/week, PageUp/PageDown by month (Shift: year), Home/End to the
 * week's start/end, Enter picks, Escape closes.
 */
const meta = {
  title: "Atoms/DatePicker",
  component: DatePicker,
  args: { value: null, onChange: fn(), placeholder: "Select date", "aria-label": "Date" },
  argTypes: {
    value: { control: "text" },
    showTime: { control: "boolean" },
    disabled: { control: "boolean" },
    allowClear: { control: "boolean" },
    format: { control: "text" },
    placeholder: { control: "text" },
    renderLabel: { control: false },
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return (
      <div style={{ width: 260 }}>
        <DatePicker
          {...args}
          value={value}
          onChange={(v) => {
            setValue(v as string);
            args.onChange?.(v);
          }}
        />
      </div>
    );
  },
  decorators: [(Story) => <div style={{ minHeight: 420 }}><Story /></div>],
} satisfies Meta<typeof DatePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

const openCalendar = async (canvasElement: HTMLElement) => {
  await userEvent.click(within(canvasElement).getByRole("button", { name: /^Date/ }));
  return waitFor(() => screen.getByRole("dialog"));
};

export const Default: Story = {
  args: { value: "2026-01-10" },
  play: async ({ canvasElement, args }) => {
    const dialog = await openCalendar(canvasElement);
    await expect(within(dialog).getByText("January 2026")).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Thursday, January 15, 2026" }));
    await expect(args.onChange).toHaveBeenLastCalledWith("2026-01-15");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(within(canvasElement).getByText("2026-01-15")).toBeInTheDocument();
  },
};

/** Arrow keys move the focused day; Enter picks it. */
export const KeyboardNavigation: Story = {
  args: { value: "2026-01-15" },
  play: async ({ canvasElement, args }) => {
    await openCalendar(canvasElement);
    await waitFor(() =>
      expect(document.activeElement?.getAttribute("aria-label")).toBe("Thursday, January 15, 2026")
    );
    await userEvent.keyboard("{ArrowRight}{ArrowDown}{Enter}");
    await expect(args.onChange).toHaveBeenLastCalledWith("2026-01-23");
  },
};

/** Month and year buttons move the calendar. */
export const MonthNavigation: Story = {
  args: { value: "2026-01-15" },
  play: async ({ canvasElement }) => {
    const dialog = await openCalendar(canvasElement);
    await userEvent.click(within(dialog).getByRole("button", { name: "Next month" }));
    await expect(within(dialog).getByText("February 2026")).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Previous year" }));
    await expect(within(dialog).getByText("February 2025")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
  },
};

/** With `showTime`, the day and time are committed with OK. */
export const WithTime: Story = {
  args: { value: "2026-03-14 10:30:00", showTime: true },
  play: async ({ canvasElement, args }) => {
    const dialog = await openCalendar(canvasElement);
    await userEvent.click(within(dialog).getByRole("button", { name: "Monday, March 16, 2026" }));
    await expect(args.onChange).not.toHaveBeenCalled();
    const hours = within(dialog).getByRole("spinbutton", { name: "Hours" });
    await userEvent.clear(hours);
    await userEvent.type(hours, "18");
    await userEvent.click(within(dialog).getByRole("button", { name: "OK" }));
    await expect(args.onChange).toHaveBeenLastCalledWith("2026-03-16 18:30:00");
  },
};

/** A custom display format is used for both the field and the output. */
export const CustomFormat: Story = {
  args: { value: "2026-03-14", format: "DD.MM.YYYY" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("14.03.2026")).toBeInTheDocument();
  },
};

export const Disabled: Story = {
  args: { disabled: true, value: "2026-03-14" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button", { name: /^Date/ })).toBeDisabled();
  },
};

/** A stored string that isn't a date is shown as is; clicking it opens the calendar. */
export const StringValue: Story = {
  args: { value: "{{now}}" },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByText("{{now}}"));
    await waitFor(() => expect(screen.getByRole("dialog")).toBeInTheDocument());
    await userEvent.keyboard("{Escape}");
  },
};

/** `undefined` / `null` show the placeholder, never today's date. */
export const UndefinedValue: Story = {
  args: { value: undefined },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Select date")).toBeInTheDocument();
  },
};

/** The selected day uses the ui-kit accent colour. */
export const ThemedPopup: Story = {
  args: { value: "2026-03-14" },
  play: async ({ canvasElement }) => {
    const dialog = await openCalendar(canvasElement);
    const selected = within(dialog).getByRole("button", { name: "Saturday, March 14, 2026" });
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--color-accent").trim();
    const probe = document.createElement("div");
    probe.style.color = accent;
    document.body.appendChild(probe);
    const accentRgb = getComputedStyle(probe).color;
    probe.remove();
    await expect(getComputedStyle(selected).backgroundColor).toBe(accentRgb);
    await userEvent.keyboard("{Escape}");
  },
};

/** Clearing emits null. */
export const ClearEmitsNull: Story = {
  args: { value: "2026-03-14" },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Clear date" }));
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
  },
};
