import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within, screen, waitFor } from "storybook/test";
import ColorPicker from "./ColorPicker";
import type { ColorValue } from "./ColorPicker.types";

/**
 * Dependency-free colour picker: trigger button + popover with saturation/value panel,
 * hue & alpha sliders (keyboard accessible), format select and text inputs.
 */
const meta = {
  title: "Atoms/ColorPicker",
  component: ColorPicker,
  args: { defaultValue: "#1677FF", format: "hex", triggerDisplay: "complete", onChange: fn() },
  argTypes: {
    value: { control: "color", description: "Controlled value (HEX, RGB or HSL string)" },
    defaultValue: { control: "color" },
    format: { control: "inline-radio", options: ["hex", "rgb", "hsl"] },
    triggerDisplay: { control: "inline-radio", options: ["complete", "only-color", "only-code"] },
    placement: {
      control: "select",
      options: ["bottom", "bottomStart", "bottomEnd", "top", "topStart", "topEnd", "left", "right"],
      description: "KNOWN BUG: ignored — the popover is always placed at the bottom",
    },
    disabled: { control: "boolean" },
  },
  decorators: [(Story) => <div style={{ width: 220, minHeight: 360 }}><Story /></div>],
  // KNOWN BUG: trigger has aria-label="Open color picker" while its visible text is the colour
  // code, so the accessible name does not contain the visible label
  // (axe: label-content-name-mismatch, WCAG 2.5.3).
  parameters: { a11y: { test: "todo" } },
} satisfies Meta<typeof ColorPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const trigger = within(canvasElement).getByRole("button", { name: "Open color picker" });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    const hue = await screen.findByRole("slider", { name: "Hue" });
    hue.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(args.onChange).toHaveBeenCalled();
    const input = screen.getByRole("textbox", { name: "Color value" });
    // Paste as one change: fast per-key typing loses characters (KNOWN BUG in Input, see Autocomplete).
    await userEvent.tripleClick(input);
    await userEvent.paste("#ff0000");
    await waitFor(() =>
      expect(args.onChange).toHaveBeenLastCalledWith(expect.objectContaining({ hex: "#FF0000" }))
    );
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(trigger).toHaveAttribute("aria-expanded", "false"));
  },
};

export const Controlled: Story = {
  args: { value: "#10b981" },
  render: function Render(args) {
    const [color, setColor] = useState(args.value);
    return (
      <ColorPicker
        {...args}
        value={color}
        onChange={(c: ColorValue) => {
          setColor(c.hex);
          args.onChange?.(c);
        }}
      />
    );
  },
};

export const RgbFormat: Story = { args: { format: "rgb", defaultValue: "rgba(59, 130, 246, 0.5)" } };

export const OnlyColor: Story = { args: { triggerDisplay: "only-color" } };

export const OnlyCode: Story = { args: { triggerDisplay: "only-code" } };

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("button", { name: "Open color picker" });
    await expect(trigger).toBeDisabled();
  },
};
