import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import Switch from "./Switch";

const meta = {
  title: "Atoms/Switch",
  component: Switch,
  args: { checked: false, disabled: false, size: "medium", onChange: fn(), "aria-label": "Notifications" },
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
          "Toggle rendered as a visually hidden native `<input type=\"checkbox\" role=\"switch\">` — focusable, operable with Space, named via `label` or `aria-label`.",
      },
    },
  },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

const getParts = (canvasElement: HTMLElement) => {
  const input = within(canvasElement).getAllByRole("switch")[0] as HTMLInputElement;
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
  play: async ({ canvasElement, args }) => {
    const { input } = getParts(canvasElement);
    await userEvent.tab();
    await expect(input).toHaveFocus();
    await expect(input).toHaveAccessibleName("Notifications");
    await userEvent.keyboard(" ");
    await expect(args.onChange).toHaveBeenLastCalledWith(true);
    await expect(input).toBeChecked();
  },
};

export const WithLabel: Story = {
  args: { label: "Enable history", "aria-label": undefined },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("switch", { name: "Enable history" });
    await userEvent.click(canvas.getByText("Enable history"));
    await expect(args.onChange).toHaveBeenLastCalledWith(true);
    await expect(input).toBeChecked();
  },
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
      {(["extra-small", "small", "medium", "large"] as const).map((size) => (
        <Switch key={size} {...args} aria-label={`Switch ${size}`} size={size} checked />
      ))}
    </div>
  ),
};
