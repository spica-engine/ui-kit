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
  args: { "aria-label": "Active" },
  play: async ({ canvasElement, args }) => {
    // The name carries the visible value too, so speech users can say what they see.
    const box = within(canvasElement).getByRole("checkbox", { name: "Active: false" });
    await expect(box).toHaveAttribute("aria-checked", "false");
    await userEvent.click(box);
    await expect(args.onChange).toHaveBeenCalledWith(true);
    await expect(box).toHaveAttribute("aria-checked", "true");
    await expect(box).toHaveTextContent("true");
    await expect(box).toHaveAccessibleName("Active: true");
    // keyboard toggle
    box.focus();
    await userEvent.keyboard(" ");
    await expect(args.onChange).toHaveBeenLastCalledWith(false);
  },
};

export const Checked: Story = {
  args: { checked: true },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement, args }) => {
    const box = within(canvasElement).getByRole("checkbox");
    await expect(box).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(box);
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

/** Without onChange it is a read-only display: plain text, not a focusable checkbox. */
export const ReadOnly: Story = {
  args: { checked: true },
  render: (args) => <BooleanMinimizedInput checked={args.checked} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("checkbox")).toBeNull();
    await expect(canvas.getByText("true")).not.toHaveAttribute("tabindex");
  },
};
