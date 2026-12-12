import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import Checkbox from "./Checkbox";

const meta = {
  title: "Atoms/Checkbox",
  component: Checkbox,
  args: { label: "Accept terms", checked: false, onChange: fn() },
  argTypes: {
    checked: { control: "boolean" },
    disabled: { control: "boolean" },
    indeterminate: { control: "boolean" },
    label: { control: "text" },
    onChange: {
      description:
        "Fired on click of the whole row. Note: receives the MouseEvent cast as a ChangeEvent; read the new state from your own `checked` value.",
    },
  },
  // Controlled: the component is fully controlled, so toggle state here.
  render: function Render(args) {
    const [checked, setChecked] = useState(args.checked);
    return (
      <Checkbox
        {...args}
        checked={checked}
        onChange={(e) => {
          setChecked((c) => !c);
          args.onChange?.(e);
        }}
      />
    );
  },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

// KNOWN BUG: the native <input type="checkbox"> is `display: none` (Checkbox.module.scss) and the
// visible label text is not associated with it, so the control is not in the accessibility tree
// and cannot be focused/toggled with the keyboard. Queries below therefore need `hidden: true`.
export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const box = canvas.getByRole("checkbox", { hidden: true });
    await expect(box).not.toBeChecked();
    await userEvent.click(canvas.getByText("Accept terms"));
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    await expect(box).toBeChecked();
    await userEvent.click(canvas.getByText("Accept terms"));
    await expect(box).not.toBeChecked();
  },
};

export const Checked: Story = { args: { checked: true } };

export const Indeterminate: Story = {
  args: { indeterminate: true },
  play: async ({ canvasElement }) => {
    const box = within(canvasElement).getByRole("checkbox", { hidden: true }) as HTMLInputElement;
    await expect(box.indeterminate).toBe(true);
  },
};

// KNOWN BUG: disabled state is rendered with opacity on the whole row; since the real input is
// hidden, axe cannot tell the text belongs to a disabled control and reports color-contrast.
export const Disabled: Story = {
  args: { disabled: true },
  parameters: { a11y: { test: "todo" } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("checkbox", { hidden: true })).toBeDisabled();
    await userEvent.click(canvas.getByText("Accept terms"), { pointerEventsCheck: 0 });
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const DisabledChecked: Story = {
  args: { disabled: true, checked: true },
  parameters: { a11y: { test: "todo" } }, // KNOWN BUG: see Disabled
};

export const WithoutLabel: Story = { args: { label: undefined } };
