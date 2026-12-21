import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import Progress from "./Progress";

const meta = {
  title: "Atoms/Progress",
  component: Progress,
  args: { value: 42, label: "Uploading files", showLabel: true, showValue: true },
  argTypes: {
    tone: { control: "inline-radio", options: ["accent", "success", "warning", "danger"] },
    size: { control: "inline-radio", options: ["sm", "md"] },
  },
  decorators: [
    (Story) => (
      <div style={{ width: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Progress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const bar = within(canvasElement).getByRole("progressbar", { name: "Uploading files" });
    await expect(bar).toHaveAttribute("aria-valuenow", "42");
    await expect(bar).toHaveAttribute("aria-valuetext", "42%");
  },
};

/** Unknown duration: no value, an animated bar, aria-busy. */
export const Indeterminate: Story = {
  args: { value: undefined, label: "Deploying function" },
  play: async ({ canvasElement }) => {
    const bar = within(canvasElement).getByRole("progressbar", { name: "Deploying function" });
    await expect(bar).not.toHaveAttribute("aria-valuenow");
  },
};

export const CustomValueText: Story = {
  args: { value: 3, max: 8, label: "Importing", valueText: "3 of 8 files" },
};

export const Tones: Story = {
  render: () => (
    <div style={{ display: "grid", gap: 14 }}>
      <Progress label="Storage used" value={34} showLabel showValue />
      <Progress label="Quota" value={78} tone="warning" showLabel showValue />
      <Progress label="Error budget" value={96} tone="danger" showLabel showValue />
      <Progress label="Done" value={100} tone="success" size="sm" showLabel />
    </div>
  ),
};
