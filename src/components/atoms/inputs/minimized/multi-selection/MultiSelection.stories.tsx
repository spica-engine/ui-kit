import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import MultipleSelectionMinimizedInput from "./MultiSelection";

/**
 * Compact multi-select: shows the selected values as tags (labels resolved from `options`) and
 * opens a dropdown to change them; `onChange` receives the new array.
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
    onChange: fn(),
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

/** Values can be changed (used to ignore onChange — the panel's multiselect cell couldn't be set). */
export const Editable: Story = {
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return (
      <div style={{ width: 300 }}>
        <MultipleSelectionMinimizedInput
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
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "Green" }));
    await expect(args.onChange).toHaveBeenLastCalledWith(["red", "blue", "green"]);
    await userEvent.click(canvas.getByRole("button", { name: "Remove Red" }));
    await expect(args.onChange).toHaveBeenLastCalledWith(["blue", "green"]);
    await waitFor(() => expect(canvas.queryByText("Red")).not.toBeInTheDocument());
  },
};
