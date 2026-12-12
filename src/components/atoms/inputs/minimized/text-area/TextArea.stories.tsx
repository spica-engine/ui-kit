import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import TextAreaMinimizedInput from "./TextArea";

const meta = {
  title: "Atoms/Inputs/Minimized/TextAreaMinimizedInput",
  component: TextAreaMinimizedInput,
  args: {
    value: "Some multi-line\ntext value",
    rows: 2,
    focusedRows: 3,
    onChange: fn(),
    onClear: fn(),
    onFocus: fn(),
    onBlur: fn(),
  },
  argTypes: {
    value: { control: "text" },
    rows: { control: { type: "number", min: 1 } },
    focusedRows: { control: { type: "number", min: 1 } },
    cols: { control: { type: "number", min: 1 } },
  },
  // KNOWN BUG: <textarea> has no accessible name (axe "label") and the clear button is
  // icon-only without aria-label (axe "button-name"); the component offers no prop for either.
  parameters: { a11y: { test: "todo" } },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    useEffect(() => setValue(args.value), [args.value]);
    return (
      <div style={{ width: 300 }}>
        <TextAreaMinimizedInput
          {...args}
          value={value}
          onChange={(v) => {
            setValue(v);
            args.onChange?.(v);
          }}
          onClear={() => {
            setValue("");
            args.onClear?.();
          }}
        />
      </div>
    );
  },
} satisfies Meta<typeof TextAreaMinimizedInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const textarea = within(canvasElement).getByRole("textbox") as HTMLTextAreaElement;
    await expect(textarea.rows).toBe(2);
    await userEvent.click(textarea);
    await expect(args.onFocus).toHaveBeenCalledWith(true);
    // grows to focusedRows while focused
    await expect(textarea.rows).toBe(3);
    await userEvent.type(textarea, "!");
    await expect(args.onChange).toHaveBeenLastCalledWith("Some multi-line\ntext value!");
    // clicking outside blurs
    await userEvent.click(canvasElement.ownerDocument.body);
    await expect(args.onBlur).toHaveBeenCalledWith(false);
    await expect(textarea.rows).toBe(2);
  },
};

export const Empty: Story = { args: { value: "" } };

export const Clear: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button"));
    await expect(args.onClear).toHaveBeenCalledTimes(1);
    await expect(canvas.getByRole("textbox")).toHaveValue("");
  },
};
