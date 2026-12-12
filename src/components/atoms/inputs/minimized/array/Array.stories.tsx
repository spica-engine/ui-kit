import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, fn, userEvent, waitFor, within } from "storybook/test";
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
  // KNOWN BUG: the per-item remove buttons are icon-only (×) without aria-label (axe "button-name").
  parameters: { a11y: { test: "todo" } },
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
    await expect(canvas.getByRole("button", { name: "1" })).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "2" })).toBeInTheDocument();
  },
};

export const Empty: Story = { args: { value: [] } };

export const AddItem: Story = {
  args: { value: [] },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "+" }));
    await expect(args.onChange).toHaveBeenCalledWith([""]);
    await waitFor(() => expect(document.querySelector("[data-popover-content]")).not.toBeNull());
  },
};

export const RemoveItem: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    // Remove buttons are `visibility: hidden` until the item is hovered via CSS :hover, which
    // synthetic events can't trigger — so query hidden ones and dispatch the click directly.
    // (KNOWN BUG: this also makes them unreachable by keyboard.)
    const removeButtons = canvas
      .getAllByRole("button", { hidden: true })
      .filter((b) => !b.textContent?.trim());
    fireEvent.click(removeButtons[0]);
    await expect(args.onChange).toHaveBeenCalledWith(["beta"]);
  },
};
