import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import SegmentedControl, { TypeSegmentedControl } from "./SegmentedControl";

const onChange = fn();

const Controlled = (args: TypeSegmentedControl) => {
  const [value, setValue] = useState(args.value);
  return (
    <SegmentedControl
      {...args}
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
};

const meta = {
  title: "Atoms/SegmentedControl",
  component: SegmentedControl,
  args: {
    "aria-label": "Time range",
    value: "week",
    onChange: fn(),
    size: "md",
    options: [
      { value: "day", label: "Day" },
      { value: "week", label: "Week" },
      { value: "month", label: "Month" },
      { value: "year", label: "Year" },
    ],
  },
  argTypes: {
    size: { control: "inline-radio", options: ["sm", "md"] },
  },
  render: (args) => <Controlled {...args} />,
} satisfies Meta<typeof SegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    onChange.mockClear();
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("radiogroup", { name: "Time range" })).toBeVisible();
    const week = canvas.getByRole("radio", { name: "Week" });
    await expect(week).toHaveAttribute("aria-checked", "true");
    await expect(week).toHaveAttribute("tabindex", "0");
    await expect(canvas.getByRole("radio", { name: "Day" })).toHaveAttribute("tabindex", "-1");

    await userEvent.click(canvas.getByRole("radio", { name: "Month" }));
    await expect(onChange).toHaveBeenLastCalledWith("month");
    await expect(canvas.getByRole("radio", { name: "Month" })).toHaveAttribute("aria-checked", "true");

    // Arrow keys move focus and selection, wrapping around.
    await userEvent.keyboard("{ArrowRight}");
    const year = canvas.getByRole("radio", { name: "Year" });
    await expect(year).toHaveFocus();
    await expect(year).toHaveAttribute("aria-checked", "true");
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByRole("radio", { name: "Day" })).toHaveFocus();
    await userEvent.keyboard("{End}");
    await expect(year).toHaveAttribute("aria-checked", "true");
    await userEvent.keyboard("{Home}");
    await expect(onChange).toHaveBeenLastCalledWith("day");
    await userEvent.keyboard("{ArrowLeft}");
    await expect(year).toHaveFocus();

    // Tab leaves the group in one step (roving tabindex).
    await userEvent.tab();
    await expect(canvasElement.contains(document.activeElement)).toBe(false);
  },
};

export const Small: Story = { args: { size: "sm" } };

export const WithIcons: Story = {
  args: {
    "aria-label": "View",
    value: "grid",
    options: [
      { value: "list", label: "List", icon: "viewList" },
      { value: "grid", label: "Grid", icon: "gridView" },
    ],
  },
};

export const FullWidth: Story = {
  args: { fullWidth: true },
  decorators: [
    (Story) => (
      <div style={{ width: 420 }}>
        <Story />
      </div>
    ),
  ],
};

/** Disabled segments are skipped by the arrow keys. */
export const DisabledOption: Story = {
  args: {
    value: "day",
    options: [
      { value: "day", label: "Day" },
      { value: "week", label: "Week", disabled: true },
      { value: "month", label: "Month" },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("radio", { name: "Week" })).toBeDisabled();
    canvas.getByRole("radio", { name: "Day" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    const month = canvas.getByRole("radio", { name: "Month" });
    await expect(month).toHaveFocus();
    await expect(month).toHaveAttribute("aria-checked", "true");
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    for (const radio of within(canvasElement).getAllByRole("radio")) {
      await expect(radio).toBeDisabled();
    }
  },
};

/** Long labels end in an ellipsis; the full text is in the title. */
export const LongLabels: Story = {
  args: {
    fullWidth: true,
    value: "a",
    options: [
      { value: "a", label: "Everything that happened recently" },
      { value: "b", label: "Only the items assigned to me personally" },
      { value: "c", label: "Archived" },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ width: 280 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole("radiogroup");
    await expect(group.scrollWidth).toBeLessThanOrEqual(group.clientWidth + 1);
    await expect(canvas.getByRole("radio", { name: "Only the items assigned to me personally" })).toHaveAttribute(
      "title",
      "Only the items assigned to me personally"
    );
  },
};

export const DarkTheme: Story = {
  globals: { theme: "dark" },
};
