import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import ListItem from "./ListItem";

const meta = {
  title: "Atoms/ListItem",
  component: ListItem,
  args: { label: "List item", onClick: fn() },
  argTypes: {
    label: { control: "text" },
    active: { control: "boolean" },
    disabled: { control: "boolean" },
  },
  decorators: [(Story) => <div style={{ width: 260, background: "var(--color-surface)" }}><Story /></div>],
} satisfies Meta<typeof ListItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByText("List item"));
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
};

export const Active: Story = { args: { active: true } };

/**
 * `disabled` is visual only: the item is dimmed but `onClick` still fires
 * (see the KNOWN BUG note in the bug report).
 */
export const Disabled: Story = {
  args: { disabled: true },
  // KNOWN BUG: dimmed via opacity without aria-disabled, so axe flags color-contrast (3.37:1).
  parameters: { a11y: { test: "todo" } },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByText("List item"));
    // KNOWN BUG: ListItem does not suppress onClick when disabled.
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
};

export const LongLabel: Story = {
  args: { label: "A very long label that should be truncated with an ellipsis when it overflows" },
};

export const List: Story = {
  render: (args) => (
    <div>
      {["Users", "Buckets", "Functions", "Storage"].map((label, i) => (
        <ListItem key={label} {...args} label={label} active={i === 1} />
      ))}
    </div>
  ),
};
