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

/** `disabled`: exposed via aria-disabled, removed from the tab order and clicks are ignored. */
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement, args }) => {
    const item = within(canvasElement).getByRole("button", { name: "List item" });
    await expect(item).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(within(canvasElement).getByText("List item"));
    await expect(args.onClick).not.toHaveBeenCalled();
  },
};

/** Clickable items are keyboard operable (Tab + Enter/Space). */
export const Keyboard: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.tab();
    await expect(within(canvasElement).getByRole("button", { name: "List item" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    await expect(args.onClick).toHaveBeenCalledTimes(2);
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
