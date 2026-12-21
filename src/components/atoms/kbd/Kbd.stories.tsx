import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import Kbd from "./Kbd";

const meta = {
  title: "Atoms/Kbd",
  component: Kbd,
  args: { children: "K", size: "md" },
  argTypes: {
    size: { control: "inline-radio", options: ["sm", "md"] },
    separator: { control: "inline-radio", options: ["plus", "none"] },
  },
} satisfies Meta<typeof Kbd>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const key = canvasElement.querySelector("kbd");
    await expect(key).toHaveTextContent("K");
  },
};

/** Individual keys placed side by side. */
export const SideBySide: Story = {
  render: () => (
    <span style={{ display: "inline-flex", gap: 4 }}>
      <Kbd>⌘</Kbd>
      <Kbd>K</Kbd>
    </span>
  ),
};

/** `keys` renders each key in its own nested <kbd> with a "+" between them. */
export const Combination: Story = {
  args: { keys: ["Ctrl", "Shift", "P"] },
  play: async ({ canvasElement }) => {
    const outer = canvasElement.querySelector("kbd")!;
    await expect(outer.querySelectorAll("kbd")).toHaveLength(3);
    await expect(outer).toHaveTextContent("Ctrl+Shift+P");
  },
};

export const NoSeparator: Story = {
  args: { keys: ["⌘", "K"], separator: "none" },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("kbd")).toHaveTextContent("⌘K");
  },
};

export const Small: Story = { args: { keys: ["Alt", "Enter"], size: "sm" } };

/** Inline in running text. */
export const InText: Story = {
  render: () => (
    <p style={{ margin: 0, fontSize: 13, color: "var(--color-text-primary)" }}>
      Press <Kbd keys={["Ctrl", "K"]} size="sm" /> to open the command menu, or <Kbd size="sm">Esc</Kbd>{" "}
      to close it.
    </p>
  ),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Esc")).toBeVisible();
  },
};

/** A long key name ends in an ellipsis in a narrow container. */
export const LongKey: Story = {
  args: { children: "Print Screen / System Request" },
  decorators: [
    (Story) => (
      <div style={{ width: 90 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const box = canvasElement.firstElementChild as HTMLElement;
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
  },
};

export const DarkTheme: Story = {
  globals: { theme: "dark" },
  args: { keys: ["Ctrl", "Alt", "Delete"] },
};
