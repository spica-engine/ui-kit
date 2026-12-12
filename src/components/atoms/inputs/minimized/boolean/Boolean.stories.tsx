import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import BooleanMinimizedInput from "./Boolean";

const meta = {
  title: "Atoms/Inputs/Minimized/BooleanMinimizedInput",
  component: BooleanMinimizedInput,
  args: { checked: false, disabled: false, onChange: fn() },
  argTypes: {
    checked: { control: "boolean", description: "Current value" },
    disabled: { control: "boolean" },
  },
  render: function Render(args) {
    const [checked, setChecked] = useState(args.checked);
    useEffect(() => setChecked(args.checked), [args.checked]);
    return (
      <BooleanMinimizedInput
        {...args}
        checked={checked}
        onChange={(value) => {
          setChecked(value);
          args.onChange?.(value);
        }}
      />
    );
  },
} satisfies Meta<typeof BooleanMinimizedInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  // KNOWN BUG: role="checkbox" span has no accessible name and no prop to provide one (aria-toggle-field-name / label).
  parameters: { a11y: { test: "todo" } },
  play: async ({ canvasElement, args }) => {
    const box = within(canvasElement).getByRole("checkbox");
    await expect(box).toHaveAttribute("aria-checked", "false");
    await userEvent.click(box);
    await expect(args.onChange).toHaveBeenCalledWith(true);
    await expect(box).toHaveAttribute("aria-checked", "true");
    await expect(box).toHaveTextContent("true");
    // keyboard toggle
    box.focus();
    await userEvent.keyboard(" ");
    await expect(args.onChange).toHaveBeenLastCalledWith(false);
  },
};

export const Checked: Story = {
  args: { checked: true },
  parameters: { a11y: { test: "todo" } },
};

export const Disabled: Story = {
  args: { disabled: true },
  parameters: { a11y: { test: "todo" } },
  play: async ({ canvasElement, args }) => {
    const box = within(canvasElement).getByRole("checkbox");
    await expect(box).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(box);
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};
