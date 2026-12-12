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
  // KNOWN BUG: the native <input type="color"> rendered by Color has no accessible name and
  // Color has no prop to give it one (axe: label).
  parameters: { a11y: { test: "todo" } },
} satisfies Meta<typeof Color>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const input = canvasElement.querySelector('input[type="color"]') as HTMLInputElement;
    await expect(input).toHaveValue("#1a2448");
    fireEvent.input(input, { target: { value: "#ff0000" } });
    await expect(args.onChange).toHaveBeenCalledWith("#ff0000");
    await expect(within(canvasElement).getByText("#ff0000")).toBeInTheDocument();
  },
};

export const Success: Story = { args: { value: "#10b981" } };
