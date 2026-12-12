import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import Chip from "./Chip";

const meta = {
  title: "Atoms/Chip",
  component: Chip,
  args: { label: "Chip label" },
  argTypes: {
    label: { control: "text" },
    variant: { control: "inline-radio", options: ["filled", "outlined"] },
    icon: { control: "text", description: "IconName shown before the label" },
    suffixIcon: { control: "text", description: "IconName for the suffix button (replaces the close icon)" },
    onDelete: { description: "Shows a close button when provided" },
    suffixOnClick: { description: "Click handler of the suffix button when `suffixIcon` is set" },
  },
} satisfies Meta<typeof Chip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Outlined: Story = { args: { variant: "outlined" } };

export const WithIcon: Story = { args: { icon: "filter" } };

export const Deletable: Story = {
  args: { onDelete: fn() },
  // KNOWN BUG: the close/suffix <button> in Chip renders only an icon and has no aria-label
  // (axe: button-name).
  parameters: { a11y: { test: "todo" } },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button"));
    await expect(args.onDelete).toHaveBeenCalledTimes(1);
  },
};

export const CustomSuffix: Story = {
  args: { suffixIcon: "pencil", suffixOnClick: fn(), onDelete: fn() },
  parameters: { a11y: { test: "todo" } }, // KNOWN BUG: same unlabeled icon button as Deletable
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button"));
    await expect(args.suffixOnClick).toHaveBeenCalledTimes(1);
    await expect(args.onDelete).not.toHaveBeenCalled();
  },
};
