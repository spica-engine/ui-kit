import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import Divider from "./Divider";

const meta = {
  title: "Atoms/Divider",
  component: Divider,
  args: { style: { width: 320 } },
  argTypes: {
    label: { control: "text", description: "Optional text rendered in the middle of the line" },
  },
} satisfies Meta<typeof Divider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithLabel: Story = {
  args: { label: "OR" },
  // KNOWN BUG: label colour --color-text-muted (#9ca3af) on --color-bg is 2.2:1 (axe: color-contrast).
  parameters: { a11y: { test: "todo" } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("OR")).toBeInTheDocument();
  },
};
