import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import BooleanInput from "./Boolean";

const meta = {
  title: "Atoms/Inputs/Normal/BooleanInput",
  component: BooleanInput,
  args: {
    label: "Active",
    checked: false,
    disabled: false,
    hideLabel: false,
    onChange: fn(),
  },
  argTypes: {
    label: { control: "text" },
    checked: { control: "boolean" },
    disabled: { control: "boolean" },
    hideLabel: { control: "boolean", description: "Hide the true/false text next to the toggle" },
    description: { control: "text" },
    iconName: { control: "text" },
  },
  parameters: {
    // KNOWN BUG: the role="switch" div has no accessible name (label text is not linked
    // via aria-labelledby / aria-label) -> axe aria-toggle-field-name.
    // KNOWN BUG: field header text fails color-contrast (see StringInput).
    a11y: { test: "todo" },
  },
  render: function Render(args) {
    const [checked, setChecked] = useState(args.checked);
    useEffect(() => setChecked(args.checked), [args.checked]);
    return (
      <div style={{ width: 360 }}>
        <BooleanInput
          {...args}
          checked={checked}
          onChange={(v) => {
            setChecked(v);
            args.onChange?.(v);
          }}
        />
      </div>
    );
  },
} satisfies Meta<typeof BooleanInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const toggle = within(canvasElement).getByRole("switch");
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    await userEvent.click(toggle);
    await expect(args.onChange).toHaveBeenLastCalledWith(true);
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    // keyboard: Space toggles back
    await userEvent.keyboard(" ");
    await expect(args.onChange).toHaveBeenLastCalledWith(false);
  },
};

export const Checked: Story = {
  args: { checked: true },
};

export const WithDescription: Story = {
  args: { description: "Inactive users cannot sign in." },
};

export const Disabled: Story = {
  args: { disabled: true, checked: true },
  play: async ({ canvasElement, args }) => {
    const toggle = within(canvasElement).getByRole("switch");
    await expect(toggle).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(toggle);
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const HiddenValueLabel: Story = {
  args: { hideLabel: true },
};
