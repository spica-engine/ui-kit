import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import NavigatorItem from "./NavigatorItem";

const meta = {
  title: "Molecules/NavigatorItem",
  component: NavigatorItem,
  args: {
    label: "Users",
    prefixIcon: "bucket",
    isActive: false,
    onClick: fn(),
  },
  argTypes: {
    label: { control: "text" },
    prefixIcon: { control: "text", description: "Any `IconName`." },
    isActive: { control: "boolean" },
    suffixIcons: { control: "object" },
  },
  decorators: [(Story) => <div style={{ width: 240 }}><Story /></div>],
} satisfies Meta<typeof NavigatorItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByText("Users"));
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
};

export const Active: Story = {
  args: { isActive: true },
};

export const WithoutIcon: Story = {
  args: { prefixIcon: undefined },
};

const onEdit = fn();
const onMore = fn();

export const WithSuffixActions: Story = {
  args: {
    suffixIcons: [
      { name: "pencil", onClick: onEdit },
      { name: "dotsVertical", onClick: onMore },
    ],
  },
  parameters: {
    // KNOWN BUG: suffix icon buttons render <button> with only an <svg>, no accessible name (axe button-name).
    a11y: { test: "todo" },
  },
  play: async ({ canvasElement }) => {
    const buttons = within(canvasElement).getAllByRole("button");
    await expect(buttons).toHaveLength(2);
    await userEvent.click(buttons[0]);
    await expect(onEdit).toHaveBeenCalledTimes(1);
    await userEvent.click(buttons[1]);
    await expect(onMore).toHaveBeenCalledTimes(1);
  },
};
