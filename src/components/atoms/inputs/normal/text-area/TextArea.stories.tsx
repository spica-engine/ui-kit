import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import TextAreaInput from "./TextArea";

const meta = {
  title: "Atoms/Inputs/Normal/TextAreaInput",
  component: TextAreaInput,
  args: {
    title: "Bio",
    icon: "formatAlignCenter",
    value: "",
    onChange: fn(),
  },
  argTypes: {
    title: { control: "text" },
    icon: { control: "text" },
    value: { control: "text" },
    description: { control: "text" },
    placeholder: { control: "text" },
    textAreaProps: { control: "object", description: "Forwarded to the native <textarea> (rows, disabled, …)" },
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    useEffect(() => setValue(args.value), [args.value]);
    return (
      <div style={{ width: 360 }}>
        <TextAreaInput
          {...args}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            args.onChange?.(e);
          }}
        />
      </div>
    );
  },
} satisfies Meta<typeof TextAreaInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const textarea = within(canvasElement).getByPlaceholderText("Enter Bio");
    // Title is a <label> tied to the textarea; no debug type badge.
    await expect(within(canvasElement).getByRole("textbox", { name: "Bio" })).toBe(textarea);
    await expect(within(canvasElement).queryByText("textarea")).toBeNull();
    await userEvent.type(textarea, "line one{enter}line two");
    await expect(textarea).toHaveValue("line one\nline two");
    await waitFor(() => expect(args.onChange).toHaveBeenCalled());
  },
};

export const Populated: Story = {
  args: { value: "Lorem ipsum dolor sit amet,\nconsectetur adipiscing elit." },
};

export const WithDescription: Story = {
  args: { description: "Markdown is not supported.", placeholder: "Tell us about yourself" },
};

export const Disabled: Story = {
  args: { value: "Read only content", textAreaProps: { disabled: true, rows: 3 } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("textbox")).toBeDisabled();
  },
};
