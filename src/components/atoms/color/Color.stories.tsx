import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, fn, within } from "storybook/test";
import Color from "./Color";

const meta = {
  title: "Atoms/Color",
  component: Color,
  args: { value: "#1a2448", onChange: fn() },
  argTypes: {
    value: { control: "color", description: "Hex colour value (shown as swatch + text)" },
    onChange: { description: "Called with the new hex string" },
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return (
      <Color
        {...args}
        value={value}
        onChange={(v) => {
          setValue(v);
          args.onChange?.(v);
        }}
      />
    );
  },
} satisfies Meta<typeof Color>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByLabelText("Color") as HTMLInputElement;
    await expect(input).toHaveValue("#1a2448");
    fireEvent.input(input, { target: { value: "#ff0000" } });
    await expect(args.onChange).toHaveBeenCalledWith("#ff0000");
    await expect(within(canvasElement).getByText("#ff0000")).toBeInTheDocument();
  },
};

export const Success: Story = { args: { value: "#10b981" } };

/** Empty value: the native input gets a valid "#000000" (no console format warning). */
export const EmptyValue: Story = {
  args: { value: "", inputLabel: "Background color" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByLabelText("Background color")).toHaveValue("#000000");
  },
};
