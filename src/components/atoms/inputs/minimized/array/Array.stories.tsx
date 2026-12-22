import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import ArrayMinimizedInput from "./Array";

/**
 * Array value rendered as numbered item buttons. "+" appends a default item and opens an
 * editor popover for it; the small × button removes an item.
 */
const meta = {
  title: "Atoms/Inputs/Minimized/ArrayMinimizedInput",
  component: ArrayMinimizedInput,
  args: {
    propertyKey: "tags",
    items: { type: "string", title: "Tag", properties: {} },
    value: ["alpha", "beta"],
    onChange: fn(),
  },
  argTypes: {
    propertyKey: { control: "text" },
    value: { control: "object" },
    items: { control: "object" },
    errors: { control: "object" },
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    useEffect(() => setValue(args.value), [args.value]);
    return (
      <ArrayMinimizedInput
        {...args}
        value={value}
        onChange={(v) => {
          setValue(v);
          args.onChange?.(v);
        }}
      />
    );
  },
} satisfies Meta<typeof ArrayMinimizedInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Edit item 1" })).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "Edit item 2" })).toBeInTheDocument();
  },
};

export const Empty: Story = { args: { value: [] } };

export const AddItem: Story = {
  args: { value: [] },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Add item" }));
    await expect(args.onChange).toHaveBeenCalledWith([""]);
    await waitFor(() => expect(document.querySelector("[data-popover-content]")).not.toBeNull());
  },
};

export const RemoveItem: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    // Remove buttons are named and keyboard reachable (revealed on focus, not only on hover).
    const remove = canvas.getByRole("button", { name: "Remove item 1" });
    await userEvent.tab();
    await userEvent.tab();
    await expect(remove).toHaveFocus();
    await waitFor(() => expect(getComputedStyle(remove).opacity).toBe("1"));
    await userEvent.keyboard("{Enter}");
    await expect(args.onChange).toHaveBeenCalledWith(["beta"]);
  },
};
