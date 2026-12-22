import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import InputWithIcon from "./InputWithIcon";
import Icon from "../icon/Icon";

const meta = {
  title: "Atoms/InputWithIcon",
  component: InputWithIcon,
  args: {
    dimensionX: 300,
    prefix: { children: <Icon name="magnify" /> },
    inputProps: { placeholder: "Search", "aria-label": "Search", onChange: fn() },
  },
  argTypes: {
    inputProps: { control: "object", description: "Props forwarded to the inner `Input`" },
    prefix: { control: false },
    suffix: { control: false },
    gap: { control: { type: "number", min: 0 } },
  },
} satisfies Meta<typeof InputWithIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByRole("textbox", { name: "Search" });
    await userEvent.type(input, "bucket");
    await expect(input).toHaveValue("bucket");
    await waitFor(() => expect(args.inputProps?.onChange).toHaveBeenCalled());
  },
};

export const WithSuffix: Story = {
  args: {
    suffix: { children: <Icon name="close" size="sm" /> },
    inputProps: { placeholder: "Search", "aria-label": "Search", value: "Some text" },
  },
};

export const Disabled: Story = {
  args: {
    inputProps: { placeholder: "Disabled", "aria-label": "Disabled input", disabled: true },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("textbox")).toBeDisabled();
  },
};
