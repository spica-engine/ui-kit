import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, fn, userEvent, waitFor, within } from "storybook/test";
import ColorInput from "./Color";

const meta = {
  title: "Atoms/Inputs/Normal/ColorInput",
  component: ColorInput,
  args: {
    label: "Brand color",
    value: "#1a2448",
    onChange: fn(),
  },
  argTypes: {
    label: { control: "text" },
    value: { control: "color" },
    description: { control: "text" },
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    useEffect(() => setValue(args.value), [args.value]);
    return (
      <div style={{ width: 360 }}>
        <ColorInput
          {...args}
          value={value}
          onChange={(v) => {
            setValue(v);
            args.onChange?.(v);
          }}
        />
      </div>
    );
  },
} satisfies Meta<typeof ColorInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvasElement.querySelector('input[type="color"]') as HTMLInputElement;
    // The swatch is named by the visible label.
    await expect(input).toHaveAccessibleName("Brand color");
    await expect(input).toHaveValue("#1a2448");
    // Native colour dialogs can't be driven; dispatch the change directly.
    fireEvent.input(input, { target: { value: "#ff0000" } });
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith("#ff0000"));
    await expect(canvas.getByRole("textbox", { name: "Brand color hex value" })).toHaveValue("#ff0000");
  },
};

/** Hex values can be typed (3 or 6 digits, with or without "#"). */
export const HexEntry: Story = {
  play: async ({ canvasElement, args }) => {
    const hex = within(canvasElement).getByRole("textbox", { name: "Brand color hex value" });
    await userEvent.clear(hex);
    await userEvent.type(hex, "0f0");
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith("#00ff00"));
    const swatch = canvasElement.querySelector('input[type="color"]') as HTMLInputElement;
    await expect(swatch).toHaveValue("#00ff00");
  },
};

/** An empty value never reaches `<input type="color">` as "" (browser warning). */
export const EmptyValue: Story = {
  args: { value: "" },
  play: async ({ canvasElement }) => {
    const swatch = canvasElement.querySelector('input[type="color"]') as HTMLInputElement;
    await expect(swatch.getAttribute("value")).toBe("#000000");
  },
};

export const WithDescription: Story = {
  args: { description: "Used for buttons and links." },
};

export const WithError: Story = {
  args: { errorMessage: "Color is required" } as never,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Color is required")).toBeInTheDocument();
  },
};
