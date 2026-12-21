import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import CircularProgress from "./CircularProgress";

const meta = {
  title: "Atoms/CircularProgress",
  component: CircularProgress,
  args: { percent: 42 },
  argTypes: {
    percent: { control: { type: "range", min: 0, max: 100, step: 1 } },
    size: { control: "inline-radio", options: ["xxs", "xs", "sm", "md", "lg", "xl"] },
    strokeWidth: { control: { type: "number", min: 1, max: 20 } },
    showLabel: { control: "boolean" },
    status: { control: "inline-radio", options: ["normal", "success", "danger"] },
    label: { control: "text" },
  },
} satisfies Meta<typeof CircularProgress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("42%")).toBeVisible();
    const bar = within(canvasElement).getByRole("progressbar", { name: "Progress" });
    await expect(bar).toHaveAttribute("aria-valuenow", "42");
    await expect(bar).toHaveAttribute("aria-valuemax", "100");
  },
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
      {(["xxs", "xs", "sm", "md", "lg", "xl"] as const).map((size) => (
        <CircularProgress key={size} {...args} size={size} />
      ))}
    </div>
  ),
};

export const Success: Story = { args: { percent: 100, status: "success" } };

export const Danger: Story = { args: { percent: 60, status: "danger" } };

export const CustomLabel: Story = { args: { label: "3/7" } };

export const WithoutLabel: Story = { args: { showLabel: false } };

/** Percent is clamped to 0–100. */
export const Clamped: Story = {
  args: { percent: 150 },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("100%")).toBeVisible();
    await expect(within(canvasElement).getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
  },
};
