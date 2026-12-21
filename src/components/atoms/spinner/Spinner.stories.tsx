import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import Spinner from "./Spinner";

const meta = {
  title: "Atoms/Spinner",
  component: Spinner,
  argTypes: {
    size: { control: "inline-radio", options: ["small", "medium", "large", "xlarge"] },
    color: { control: "select", options: ["primary", "default", "success", "danger", "soft", "transparent"] },
    speed: { control: "inline-radio", options: ["fast", "normal", "slow"] },
    spinning: { control: "boolean" },
    spinnerClassName: { control: "text" },
    children: { control: "text", description: "Content to overlay the spinner on" },
  },
} satisfies Meta<typeof Spinner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    // Announced as a status with an accessible name.
    await expect(within(canvasElement).getByRole("status", { name: "Loading" })).toBeInTheDocument();
  },
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
      {(["small", "medium", "large", "xlarge"] as const).map((size) => (
        <Spinner key={size} {...args} size={size} />
      ))}
    </div>
  ),
};

export const Colors: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
      {(["primary", "default", "success", "danger", "soft"] as const).map((color) => (
        <Spinner key={color} {...args} color={color} />
      ))}
    </div>
  ),
};

export const Speeds: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: 16 }}>
      {(["fast", "normal", "slow"] as const).map((speed) => (
        <Spinner key={speed} {...args} speed={speed} />
      ))}
    </div>
  ),
};

/** Wrapping content: the spinner is overlaid while `spinning` is true. */
export const WithContent: Story = {
  args: {
    children: (
      <div style={{ padding: 24, border: "1px solid var(--color-border)" }}>Loading content…</div>
    ),
  },
};

export const NotSpinning: Story = {
  args: {
    spinning: false,
    children: <div style={{ padding: 24 }}>Loaded content</div>,
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Loaded content")).toBeVisible();
  },
};
