import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import DateRangePicker, { TypeDateRange } from "./DateRangePicker";

const onChange = fn();
const initial: TypeDateRange = {
  begin: new Date(Date.UTC(2026, 2, 13, 9, 0)).toISOString(),
  end: new Date(Date.UTC(2026, 2, 14, 9, 0)).toISOString(),
};

const Controlled = () => {
  const [preset, setPreset] = useState("24h");
  const [range, setRange] = useState(initial);
  return (
    <DateRangePicker
      preset={preset}
      range={range}
      onChange={(p, r) => {
        setPreset(p);
        setRange(r);
        onChange(p, r);
      }}
    />
  );
};

const meta = {
  title: "Molecules/DateRangePicker",
  component: DateRangePicker,
  args: { preset: "24h", range: initial, onChange },
  render: () => <Controlled />,
} satisfies Meta<typeof DateRangePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Last 24h" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(canvas.getByRole("button", { name: "Last 7d" }));
    await expect(canvas.getByRole("button", { name: "Last 7d" })).toHaveAttribute("aria-pressed", "true");
    const [preset, range] = onChange.mock.lastCall as [string, TypeDateRange];
    await expect(preset).toBe("7d");
    const days = (Date.parse(range.end) - Date.parse(range.begin)) / 86_400_000;
    await expect(Math.round(days)).toBe(7);
  },
};

export const CustomPresets: Story = {
  render: () => (
    <DateRangePicker
      preset="15m"
      range={initial}
      onChange={() => {}}
      presets={[
        { key: "15m", label: "15 min", span: 15 * 60_000 },
        { key: "1h", label: "1 hour", span: 3_600_000 },
      ]}
    />
  ),
};
