import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import NavigatorItem from "./NavigatorItem";

const meta = {
  title: "Molecules/NavigatorItem",
  component: NavigatorItem,
  args: {
    label: "Users",
    prefixIcon: "folder",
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
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button", { name: "Users" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  },
};

/** The item is reachable with Tab and activated with Enter. */
export const Keyboard: Story = {
  play: async ({ canvasElement, args }) => {
    const item = within(canvasElement).getByRole("button", { name: "Users" });
    await userEvent.tab();
    await expect(item).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
};

export const WithoutIcon: Story = {
  args: { prefixIcon: undefined },
};

const onEdit = fn();
const onMore = fn();

export const WithSuffixActions: Story = {
  args: {
    suffixIcons: [
      { name: "pencil", onClick: onEdit, ariaLabel: "Edit" },
      { name: "dotsVertical", onClick: onMore },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Icon-only buttons are named (explicit ariaLabel or humanised icon name).
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await expect(onEdit).toHaveBeenCalledTimes(1);
    await userEvent.click(canvas.getByRole("button", { name: "Dots Vertical" }));
    await expect(onMore).toHaveBeenCalledTimes(1);
  },
};
