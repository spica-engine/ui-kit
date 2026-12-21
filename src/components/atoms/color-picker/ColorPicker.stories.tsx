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
      description: "Preferred popover placement (flips when it does not fit)",
    },
    disabled: { control: "boolean" },
  },
  decorators: [(Story) => <div style={{ width: 220, minHeight: 360 }}><Story /></div>],
} satisfies Meta<typeof ColorPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    // Accessible name contains the visible colour code.
    const trigger = within(canvasElement).getByLabelText("Color #1677FF");
    // Exactly one button: Popover doesn't wrap an already-interactive trigger in role="button".
    await expect(within(canvasElement).getAllByRole("button")).toEqual([trigger]);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    const hue = await screen.findByRole("slider", { name: "Hue" });
    hue.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(args.onChange).toHaveBeenCalled();
    const input = screen.getByRole("textbox", { name: "Color value" });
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

/** Editing RGB still offers a dedicated HEX field. */
export const RgbFormat: Story = {
  args: { format: "rgb", defaultValue: "rgba(59, 130, 246, 0.5)" },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByLabelText(/^Color rgba/));
    const hex = await screen.findByRole("textbox", { name: "HEX" });
    await userEvent.tripleClick(hex);
    await userEvent.keyboard("#00ff00");
    await waitFor(() =>
      expect(args.onChange).toHaveBeenLastCalledWith(expect.objectContaining({ hex: "#00FF00" }))
    );
    await expect(screen.getByRole("textbox", { name: "Color value" })).toHaveValue("rgb(0, 255, 0)");
  },
};

/** `placement` is honoured. */
export const PlacementTop: Story = {
  args: { placement: "top" },
  decorators: [(Story) => <div style={{ paddingTop: 420, width: 220 }}><Story /></div>],
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByLabelText("Color #1677FF");
    await userEvent.click(trigger);
    const dialog = await screen.findByRole("dialog", { name: "Color picker" });
    await waitFor(() =>
      expect(dialog.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        trigger.getBoundingClientRect().top + 1
      )
    );
  },
};

export const OnlyColor: Story = { args: { triggerDisplay: "only-color" } };

export const OnlyCode: Story = { args: { triggerDisplay: "only-code" } };

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByLabelText("Color #1677FF");
    await expect(trigger).toBeDisabled();
  },
};
