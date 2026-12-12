import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import Switch from "./Switch";

const meta = {
  title: "Atoms/Switch",
  component: Switch,
  args: { checked: false, disabled: false, size: "medium", onChange: fn() },
  argTypes: {
    checked: { control: "boolean" },
    disabled: { control: "boolean" },
    size: { control: "inline-radio", options: ["extra-small", "small", "medium", "large"] },
  },
  render: function Render(args) {
    const [checked, setChecked] = useState(args.checked);
    useEffect(() => setChecked(args.checked), [args.checked]);
    return (
      <Switch
        {...args}
        checked={checked}
        onChange={(v) => {
          setChecked(v);
          args.onChange?.(v);
        }}
      />
    );
  },
  parameters: {
    docs: {
      description: {
        component:
          "KNOWN BUG: the native checkbox is `display: none` (Switch.module.scss) and there is no label/aria-label prop, so the switch is invisible to screen readers and cannot be focused or toggled with the keyboard. Axe does not flag it because the hidden input is out of the accessibility tree.",
      },
    },
  },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

// The checkbox is display:none, so interact through its <label> wrapper like a mouse user would.
const getParts = (canvasElement: HTMLElement) => {
  const input = within(canvasElement).getByRole("checkbox", { hidden: true }) as HTMLInputElement;
  return { input, label: input.closest("label") as HTMLLabelElement };
};

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const { input, label } = getParts(canvasElement);
    await expect(input).not.toBeChecked();
    await userEvent.click(label);
    await expect(args.onChange).toHaveBeenLastCalledWith(true);
    await expect(input).toBeChecked();
    await userEvent.click(label);
    await expect(args.onChange).toHaveBeenLastCalledWith(false);
    await expect(input).not.toBeChecked();
  },
};

export const Checked: Story = { args: { checked: true } };

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement, args }) => {
    const { input, label } = getParts(canvasElement);
    await expect(input).toBeDisabled();
    await userEvent.click(label, { pointerEventsCheck: 0 });
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const DisabledChecked: Story = { args: { disabled: true, checked: true } };

export const Keyboard: Story = {
  name: "Keyboard (not operable — known bug)",
  play: async ({ canvasElement, args }) => {
    // KNOWN BUG: the input is display:none, so Tab never reaches it and Space does nothing.
    await userEvent.tab();
    await expect(getParts(canvasElement).input).not.toHaveFocus();
    await userEvent.keyboard(" ");
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
      {(["extra-small", "small", "medium", "large"] as const).map((size) => (
        <Switch key={size} {...args} size={size} checked />
      ))}
    </div>
  ),
};
