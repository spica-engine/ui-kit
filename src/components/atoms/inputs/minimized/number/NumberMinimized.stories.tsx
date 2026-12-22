import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import NumberMinimizedInput from "./NumberMinimized";

/**
 * Read-only display of a number value used in table cells.
 * Note: `onChange`, `onClear`, `options`, `inputProps` are typed but not used by the component.
 */
const meta = {
  title: "Atoms/Inputs/Minimized/NumberMinimizedInput",
  component: NumberMinimizedInput,
  args: { value: 42 },
  argTypes: { value: { control: "number" } },
} satisfies Meta<typeof NumberMinimizedInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("42")).toBeInTheDocument();
  },
};

export const Zero: Story = {
  args: { value: 0 },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("0")).toBeInTheDocument();
  },
};

export const Decimal: Story = { args: { value: -3.14159 } };

export const Empty: Story = { args: { value: undefined } };
