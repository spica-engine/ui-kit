import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import TimeInput, { TypeTimeInput } from "./TimeInput";
import { clampTime, from12Hour, parseTime, stepSegment, to12Hour, typeDigit } from "./timeMath";

const onChange = fn();

const Controlled = (args: TypeTimeInput) => {
  const [value, setValue] = useState<string | null>(args.value);
  return (
    <>
      <TimeInput
        {...args}
        value={value}
        onChange={(next) => {
          setValue(next);
          onChange(next);
        }}
      />
      <button type="button" style={{ marginTop: 12, maxWidth: "100%", overflowWrap: "anywhere" }}>
        Next field
      </button>
    </>
  );
};

const meta = {
  title: "Molecules/TimeInput",
  component: TimeInput,
  args: { label: "Start time", value: "09:30", onChange: fn() },
  render: (args) => <Controlled {...args} />,
  decorators: [
    (Story) => (
      <div style={{ width: 280, maxWidth: "100%" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TimeInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    onChange.mockClear();
    const canvas = within(canvasElement);
    const group = canvas.getByRole("group", { name: "Start time" });
    const hours = within(group).getByRole("spinbutton", { name: "Hours" });
    const minutes = within(group).getByRole("spinbutton", { name: "Minutes" });
    await expect(hours).toHaveAttribute("aria-valuenow", "9");
    await expect(minutes).toHaveAttribute("aria-valuetext", "30");

    await userEvent.click(hours);
    await userEvent.keyboard("{ArrowUp}");
    await expect(onChange).toHaveBeenLastCalledWith("10:30");
    // Hours wrap around.
    await userEvent.keyboard("{Home}{ArrowDown}");
    await expect(onChange).toHaveBeenLastCalledWith("23:30");

    // Typing fills the segment and moves on.
    await userEvent.keyboard("14");
    await expect(minutes).toHaveFocus();
    await userEvent.keyboard("05");
    await expect(onChange).toHaveBeenLastCalledWith("14:05");

    await userEvent.keyboard("{ArrowLeft}");
    await expect(hours).toHaveFocus();
    // A digit that cannot start a two-digit hour completes the segment at once.
    await userEvent.keyboard("7");
    await expect(minutes).toHaveFocus();
    await expect(onChange).toHaveBeenLastCalledWith("07:05");
  },
};

/** Backspace clears a segment (value becomes null); the clear button empties all. */
export const Clearing: Story = {
  play: async ({ canvasElement }) => {
    onChange.mockClear();
    const canvas = within(canvasElement);
    const minutes = canvas.getByRole("spinbutton", { name: "Minutes" });
    await userEvent.click(minutes);
    await userEvent.keyboard("{Backspace}");
    await expect(onChange).toHaveBeenLastCalledWith(null);
    await expect(minutes).toHaveAttribute("aria-valuetext", "Empty");
    await userEvent.keyboard("45");
    await expect(onChange).toHaveBeenLastCalledWith("09:45");

    await userEvent.click(canvas.getByRole("button", { name: "Clear Start time" }));
    await expect(onChange).toHaveBeenLastCalledWith(null);
    await expect(canvas.getByRole("spinbutton", { name: "Hours" })).toHaveFocus();
    await expect(canvas.queryByRole("button", { name: "Clear Start time" })).toBeNull();
  },
};

export const TwelveHour: Story = {
  args: { hourCycle: 12, value: "13:15" },
  play: async ({ canvasElement }) => {
    onChange.mockClear();
    const canvas = within(canvasElement);
    const hours = canvas.getByRole("spinbutton", { name: "Hours" });
    const period = canvas.getByRole("spinbutton", { name: "AM/PM" });
    await expect(hours).toHaveValue("01");
    await expect(period).toHaveValue("PM");
    await userEvent.click(period);
    await userEvent.keyboard("a");
    await expect(onChange).toHaveBeenLastCalledWith("01:15");
    await userEvent.keyboard("{ArrowUp}");
    await expect(onChange).toHaveBeenLastCalledWith("13:15");
    await userEvent.click(hours);
    await userEvent.keyboard("12");
    await expect(onChange).toHaveBeenLastCalledWith("12:15");
  },
};

/** Minutes step by 15; seconds segment. */
export const StepAndSeconds: Story = {
  args: { step: 15, withSeconds: true, value: "08:07:00" },
  play: async ({ canvasElement }) => {
    onChange.mockClear();
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("spinbutton", { name: "Minutes" }));
    await userEvent.keyboard("{ArrowUp}");
    await expect(onChange).toHaveBeenLastCalledWith("08:15:00");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await expect(onChange).toHaveBeenLastCalledWith("08:45:00");
    await userEvent.keyboard("{ArrowRight}30");
    await expect(onChange).toHaveBeenLastCalledWith("08:45:30");
  },
};

/** Out-of-range times are clamped once focus leaves the field. */
export const MinMax: Story = {
  args: { min: "08:00", max: "18:00", value: "12:00", description: "Between 08:00 and 18:00" },
  play: async ({ canvasElement }) => {
    onChange.mockClear();
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("group", { name: "Start time" })).toHaveAccessibleDescription(
      "Between 08:00 and 18:00"
    );
    await userEvent.click(canvas.getByRole("spinbutton", { name: "Hours" }));
    await userEvent.keyboard("06");
    await expect(onChange).toHaveBeenLastCalledWith("06:00");
    await userEvent.click(canvas.getByRole("button", { name: "Next field" }));
    await expect(onChange).toHaveBeenLastCalledWith("08:00");
    await userEvent.click(canvas.getByRole("spinbutton", { name: "Hours" }));
    await userEvent.keyboard("21");
    await userEvent.tab();
    await userEvent.tab();
    await expect(onChange).toHaveBeenLastCalledWith("18:00");
  },
};

export const Empty: Story = { args: { value: null } };

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("spinbutton", { name: "Hours" })).toBeDisabled();
  },
};

export const WithError: Story = {
  args: { error: "Pick a time during opening hours" },
  play: async ({ canvasElement }) => {
    const hours = within(canvasElement).getByRole("spinbutton", { name: "Hours" });
    await expect(hours).toBeInvalid();
  },
};

export const DarkTheme: Story = { globals: { theme: "dark" }, args: { hourCycle: 12 } };

export const Compact: Story = { globals: { density: "compact" } };

/** In RTL the field mirrors, the time itself still reads left to right. */
export const RTL: Story = {
  globals: { direction: "rtl" },
  args: { label: "وقت البدء" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const hours = canvas.getByRole("spinbutton", { name: "Hours" });
    await userEvent.click(hours);
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByRole("spinbutton", { name: "Minutes" })).toHaveFocus();
  },
};

/** Unit checks of the helpers. */
export const HelperCases: Story = {
  play: async () => {
    await expect(parseTime("9:05")).toEqual({ hours: 9, minutes: 5, seconds: 0 });
    await expect(parseTime("23:59:59")).toEqual({ hours: 23, minutes: 59, seconds: 59 });
    await expect(parseTime("24:00")).toBeNull();
    await expect(parseTime("noon")).toBeNull();
    await expect(to12Hour(0)).toEqual({ hour: 12, period: "AM" });
    await expect(to12Hour(12)).toEqual({ hour: 12, period: "PM" });
    await expect(to12Hour(15)).toEqual({ hour: 3, period: "PM" });
    await expect(from12Hour(12, "AM")).toBe(0);
    await expect(from12Hour(12, "PM")).toBe(12);
    await expect(from12Hour(3, "PM")).toBe(15);
    await expect(stepSegment(7, 1, 0, 59, 15)).toBe(15);
    await expect(stepSegment(7, -1, 0, 59, 15)).toBe(0);
    await expect(stepSegment(0, -1, 0, 59, 15)).toBe(45);
    await expect(stepSegment(45, 1, 0, 59, 15)).toBe(0);
    await expect(stepSegment(12, 1, 1, 12)).toBe(1);
    await expect(stepSegment(1, -1, 1, 12)).toBe(12);
    await expect(stepSegment(null, -1, 0, 23)).toBe(23);
    await expect(typeDigit("", "1", 0, 23)).toEqual({ buffer: "1", value: 1, done: false });
    await expect(typeDigit("1", "9", 0, 23)).toEqual({ buffer: "", value: 19, done: true });
    await expect(typeDigit("2", "7", 0, 23)).toEqual({ buffer: "", value: 7, done: true });
    await expect(typeDigit("", "0", 1, 12)).toEqual({ buffer: "0", value: null, done: false });
    const t = (s: string) => parseTime(s)!;
    await expect(clampTime(t("07:00"), t("08:00"), t("18:00"))).toEqual(t("08:00"));
    await expect(clampTime(t("12:00"), t("08:00"), t("18:00"))).toEqual(t("12:00"));
  },
};
