import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import MultipleSelectionMinimizedInput from "./MultiSelection";

/**
 * Read-only tag list showing the selected values (labels are resolved from `options`).
 * Note: `onChange` and `selectProps` are accepted but ignored — the component is not interactive.
 */
const meta = {
  title: "Atoms/Inputs/Minimized/MultipleSelectionMinimizedInput",
  component: MultipleSelectionMinimizedInput,
  args: {
    options: [
      { label: "Red", value: "red" },
      { label: "Green", value: "green" },
      { label: "Blue", value: "blue" },
    ],
    value: ["red", "blue"],
  },
  argTypes: {
    value: { control: "object" },
    options: { control: "object" },
  },
} satisfies Meta<typeof MultipleSelectionMinimizedInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Red")).toBeInTheDocument();
    await expect(canvas.getByText("Blue")).toBeInTheDocument();
    await expect(canvas.queryByText("Green")).not.toBeInTheDocument();
  },
};

export const PrimitiveOptions: Story = {
  args: { options: ["one", "two", 3], value: ["one", 3] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("3")).toBeInTheDocument();
  },
};

export const Empty: Story = { args: { value: [] } };
