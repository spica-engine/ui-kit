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
    showValueLabel: { control: "boolean", description: "Show true/false text next to the toggle" },
    description: { control: "text" },
    iconName: { control: "text" },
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
    const toggle = within(canvasElement).getByRole("switch", { name: "Active" });
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    // No raw "true"/"false" text or debug type badge next to the switch.
    await expect(within(canvasElement).queryByText("false")).toBeNull();
    await expect(within(canvasElement).queryByText("boolean")).toBeNull();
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
  args: { hideLabel: true, showValueLabel: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByText("false")).toBeNull();
  },
};

export const WithValueLabel: Story = {
  args: { showValueLabel: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("false")).toBeInTheDocument();
  },
};

export const WithoutLabel: Story = {
  args: { label: undefined, "aria-label": "Enabled" } as never,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("switch", { name: "Enabled" })).toBeInTheDocument();
  },
};
