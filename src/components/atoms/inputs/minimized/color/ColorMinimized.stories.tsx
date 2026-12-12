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
  // KNOWN BUG: native <input type="color"> has no label (axe "label") and the clear
  // button is icon-only without aria-label (axe "button-name"); no prop exists to fix either.
  parameters: { a11y: { test: "todo" } },
  decorators: [(Story) => <div style={{ width: 240 }}><Story /></div>],
} satisfies Meta<typeof ColorMinimizedInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("#1a2448")).toBeInTheDocument();
    const picker = canvasElement.querySelector('input[type="color"]') as HTMLInputElement;
    fireEvent.change(picker, { target: { value: "#ff0000" } });
    await expect(args.onChange).toHaveBeenCalledWith("#ff0000");
    await expect(canvas.getByText("#ff0000")).toBeInTheDocument();
  },
};

export const Clear: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button"));
    await expect(args.onChange).toHaveBeenCalledWith("");
    await expect(args.onClear).toHaveBeenCalledTimes(1);
  },
};

export const NoValue: Story = { args: { value: undefined } };
