import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import BaseInput from "./BaseInput";
import Icon from "../icon/Icon";
import Text from "../text/Text";

/**
 * Low-level frame used by the form inputs: label (prefix icon + text + divider), the input
 * element passed as `children`, and a helper line (description or error message).
 */
const meta = {
  title: "Atoms/BaseInput",
  component: BaseInput,
  args: {
    description: "",
    errorMessage: "",
    disabled: false,
    readonly: false,
    forceFocus: false,
    onFocusChange: fn(),
    dimensionX: 320,
    labelProps: {
      prefix: { children: <Icon name="formatQuoteClose" /> },
      root: { children: <Text>Title</Text> },
    },
    children: <input />,
  },
  argTypes: {
    description: { control: "text" },
    errorMessage: { control: "text", description: "Shown instead of the description, in danger colour" },
    disabled: { control: "boolean" },
    readonly: { control: "boolean" },
    forceFocus: { control: "boolean" },
    children: { control: false },
    labelProps: { control: false },
  },
  render: function Render(args) {
    const [value, setValue] = useState("");
    return (
      <BaseInput {...args}>
        <input
          value={value}
          disabled={args.disabled}
          readOnly={args.readonly}
          onChange={(e) => setValue(e.target.value)}
          style={{ border: 0, outline: 0, background: "transparent", flex: 1 }}
        />
      </BaseInput>
    );
  },
} satisfies Meta<typeof BaseInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByRole("textbox", { name: "Title" });
    await userEvent.click(input);
    await expect(args.onFocusChange).toHaveBeenLastCalledWith(true);
    await userEvent.type(input, "hello");
    await expect(input).toHaveValue("hello");
    await userEvent.click(document.body);
    await expect(args.onFocusChange).toHaveBeenLastCalledWith(false);
  },
};

export const WithDescription: Story = {
  args: { description: "Shown under the field" },
  play: async ({ canvasElement }) => {
    // The helper text describes the input.
    const input = within(canvasElement).getByRole("textbox", { name: "Title" });
    await expect(input).toHaveAccessibleDescription("Shown under the field");
  },
};

export const WithError: Story = {
  args: { errorMessage: "This field is required", description: "ignored when error is set" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("This field is required")).toBeInTheDocument();
    const input = canvas.getByRole("textbox", { name: "Title" });
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(input).toHaveAccessibleDescription("This field is required");
    await expect(canvas.queryByText("ignored when error is set")).not.toBeInTheDocument();
  },
};

export const Focused: Story = { args: { forceFocus: true } };

export const Disabled: Story = {
  args: { disabled: true },
  // The label is tied to the disabled input via aria-labelledby, so axe skips its contrast.
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByText("Title"), { pointerEventsCheck: 0 });
    await expect(args.onFocusChange).not.toHaveBeenCalledWith(true);
  },
};

export const ReadOnly: Story = { args: { readonly: true } };
