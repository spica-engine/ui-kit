import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fireEvent, fn, within } from "storybook/test";
import Slider, { TypeSlider, TypeSliderValue } from "./Slider";

const onChange = fn();

const Controlled = (args: TypeSlider) => {
  const [value, setValue] = useState<TypeSliderValue>(args.value);
  return (
    <div style={{ width: 320, maxWidth: "100%" }}>
      <Slider
        {...args}
        value={value}
        onChange={(next) => {
          setValue(next);
          onChange(next);
        }}
      />
    </div>
  );
};

const meta = {
  title: "Atoms/Slider",
  component: Slider,
  args: { label: "Volume", value: 40, onChange: fn(), min: 0, max: 100, step: 1, showValue: true },
  render: (args) => <Controlled {...args} />,
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    onChange.mockClear();
    const canvas = within(canvasElement);
    const slider = canvas.getByRole("slider", { name: "Volume" });
    await expect(slider).toHaveValue("40");
    await expect(canvas.getByText("40")).toBeVisible();
    // Keyboard and dragging are native; both end in a change event.
    await fireEvent.change(slider, { target: { value: "41" } });
    await expect(onChange).toHaveBeenLastCalledWith(41);
    await expect(slider).toHaveValue("41");
    await expect(canvas.getByText("41")).toBeVisible();
  },
};

export const Formatted: Story = {
  args: {
    label: "Opacity",
    value: 0.6,
    min: 0,
    max: 1,
    step: 0.05,
    formatValue: (v: number) => `${Math.round(v * 100)}%`,
  },
  play: async ({ canvasElement }) => {
    const slider = within(canvasElement).getByRole("slider", { name: "Opacity" });
    await expect(slider).toHaveAttribute("aria-valuetext", "60%");
    await expect(within(canvasElement).getByText("60%")).toBeVisible();
  },
};

/** Two thumbs; the low one can never pass the high one. */
export const Range: Story = {
  args: {
    label: "Price",
    value: [20, 60],
    step: 10,
    formatValue: (v: number) => `$${v}`,
  },
  play: async ({ canvasElement }) => {
    onChange.mockClear();
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("group", { name: "Price" })).toBeInTheDocument();
    const low = canvas.getByRole("slider", { name: "Price minimum" });
    const high = canvas.getByRole("slider", { name: "Price maximum" });
    await expect(low).toHaveAttribute("aria-valuetext", "$20");
    await expect(high).toHaveAttribute("aria-valuetext", "$60");

    await fireEvent.change(low, { target: { value: "30" } });
    await expect(onChange).toHaveBeenLastCalledWith([30, 60]);

    // Dragging the low thumb past the high one stops at the high value.
    await fireEvent.change(low, { target: { value: "90" } });
    await expect(onChange).toHaveBeenLastCalledWith([60, 60]);
    await expect(low).toHaveValue("60");

    // And the high thumb cannot go below the low one.
    await fireEvent.change(high, { target: { value: "10" } });
    await expect(onChange).toHaveBeenLastCalledWith([60, 60]);
  },
};

export const WithMarks: Story = {
  args: {
    label: "Quality",
    value: 50,
    step: 25,
    marks: [
      { value: 0, label: "Low" },
      { value: 25 },
      { value: 50, label: "Medium" },
      { value: 75 },
      { value: 100, label: "High" },
    ],
  },
};

export const HiddenLabel: Story = {
  args: { hideLabel: true, showValue: false },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("slider", { name: "Volume" })).toBeInTheDocument();
  },
};

export const Disabled: Story = {
  args: { disabled: true, marks: [{ value: 0 }, { value: 50 }, { value: 100 }] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("slider")).toBeDisabled();
  },
};

/** A long label wraps; the value stays on one line. */
export const LongLabel: Story = {
  args: {
    label: "Maximum number of simultaneous connections allowed per client",
    value: [10, 80],
  },
  decorators: [
    (Story) => (
      <div style={{ width: 200 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const root = canvasElement.firstElementChild as HTMLElement;
    await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
  },
};

export const DarkTheme: Story = {
  globals: { theme: "dark" },
  args: { value: [25, 75], marks: [{ value: 0 }, { value: 50 }, { value: 100 }] },
};
