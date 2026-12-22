import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import Gauge from "./Gauge";

const meta = {
  title: "Molecules/Gauge",
  component: Gauge,
  args: { value: 64, max: 100, label: "Disk usage", variant: "semicircle" },
  argTypes: {
    variant: { control: "inline-radio", options: ["semicircle", "ring"] },
    value: { control: { type: "range", min: 0, max: 100 } },
  },
} satisfies Meta<typeof Gauge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const meter = within(canvasElement).getByRole("meter", { name: "Disk usage" });
    await expect(meter).toHaveAttribute("aria-valuenow", "64");
    await expect(meter).toHaveAttribute("aria-valuemin", "0");
    await expect(meter).toHaveAttribute("aria-valuemax", "100");
    await expect(meter).toHaveAttribute("aria-valuetext", "64%");
  },
};

export const Ring: Story = { args: { variant: "ring", size: 120 } };

/** Thresholds turn the gauge amber, then red. */
export const Thresholds: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
      {[35, 78, 95].map((value) => (
        <Gauge
          key={value}
          {...args}
          value={value}
          label={`Memory ${value}`}
          thresholds={{ warning: 70, danger: 90 }}
        />
      ))}
    </div>
  ),
};

/** `danger` below `warning`: low values are bad (e.g. remaining balance). */
export const LowIsBad: Story = {
  args: {
    value: 12,
    label: "Battery",
    variant: "ring",
    thresholds: { warning: 30, danger: 15 },
  },
};

/** Custom value text and caption; the text is also the meter's `aria-valuetext`. */
export const CustomFormat: Story = {
  args: {
    value: 7.4,
    max: 20,
    label: "Storage",
    caption: "of 20 GB",
    formatValue: (v: number) => `${v} GB`,
    thresholds: { warning: 15, danger: 18 },
  },
  play: async ({ canvasElement }) => {
    const meter = within(canvasElement).getByRole("meter", { name: "Storage" });
    await expect(meter).toHaveAttribute("aria-valuetext", "7.4 GB");
  },
};

/** Values outside the range are clamped. */
export const OutOfRange: Story = {
  args: { value: 140, label: "Clamped value" },
  play: async ({ canvasElement }) => {
    const meter = within(canvasElement).getByRole("meter", { name: "Clamped value" });
    await expect(meter).toHaveAttribute("aria-valuenow", "100");
  },
};

export const Empty: Story = { args: { value: 0, label: "Nothing used yet" } };

const LiveDemo = () => {
  const [value, setValue] = useState(40);
  return (
    <div style={{ display: "grid", gap: 12, justifyItems: "start" }}>
      <Gauge value={value} label="Load" thresholds={{ warning: 60, danger: 85 }} />
      <button type="button" onClick={() => setValue((v) => Math.min(100, v + 25))}>
        Increase
      </button>
    </div>
  );
};

export const Updating: Story = {
  render: () => <LiveDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const meter = canvas.getByRole("meter", { name: "Load" });
    await userEvent.click(canvas.getByRole("button", { name: "Increase" }));
    await expect(meter).toHaveAttribute("aria-valuenow", "65");
  },
};

/** Long labels wrap in a narrow gauge. */
export const LongLabel: Story = {
  args: { size: 100, label: "Average processor utilisation across all regions" },
};
