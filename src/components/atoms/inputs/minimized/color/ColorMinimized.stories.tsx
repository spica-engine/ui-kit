import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, fn, userEvent, within } from "storybook/test";
import ColorMinimizedInput from "./ColorMinimized";

const meta = {
  title: "Atoms/Inputs/Minimized/ColorMinimizedInput",
  component: ColorMinimizedInput,
  args: { value: "#1a2448", onChange: fn(), onClear: fn() },
  argTypes: {
    value: { control: "color" },
  },
  decorators: [(Story) => <div style={{ width: 240 }}><Story /></div>],
} satisfies Meta<typeof ColorMinimizedInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("#1a2448")).toBeInTheDocument();
    const picker = canvasElement.querySelector('input[type="color"]') as HTMLInputElement;
    await expect(picker).toHaveAccessibleName("Color");
    fireEvent.change(picker, { target: { value: "#ff0000" } });
    await expect(args.onChange).toHaveBeenCalledWith("#ff0000");
    await expect(canvas.getByText("#ff0000")).toBeInTheDocument();
  },
};

export const Clear: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Clear color" }));
    await expect(args.onChange).toHaveBeenCalledWith("");
    await expect(args.onClear).toHaveBeenCalledTimes(1);
    // The swatch never receives "" (invalid for <input type="color">).
    const picker = canvasElement.querySelector('input[type="color"]') as HTMLInputElement;
    await expect(picker.value).toBe("#000000");
  },
};

export const NoValue: Story = { args: { value: undefined } };

/** The swatch follows the `value` prop after mount. */
export const ControlledValue: Story = {
  render: function Render(args) {
    const [value, setValue] = useState("#1a2448");
    return (
      <>
        <button type="button" onClick={() => setValue("#00ff00")}>
          Set green
        </button>
        <ColorMinimizedInput {...args} value={value} />
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Set green" }));
    await expect(canvas.getByText("#00ff00")).toBeInTheDocument();
    const picker = canvasElement.querySelector('input[type="color"]') as HTMLInputElement;
    await expect(picker.value).toBe("#00ff00");
  },
};
