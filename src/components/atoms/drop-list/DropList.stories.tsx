import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import DropList from "./DropList";

const meta = {
  title: "Atoms/DropList",
  component: DropList,
  args: { active: 0, length: 3, maxItems: 5, onChange: fn(), onCreate: fn(), onDelete: fn() },
  argTypes: {
    active: { control: { type: "number", min: 0 } },
    length: { control: { type: "number", min: 0 } },
    maxItems: { control: { type: "number", min: 0 } },
  },
  render: function Render(args) {
    const [length, setLength] = useState(args.length ?? 0);
    const [active, setActive] = useState(args.active ?? 0);
    return (
      <DropList
        {...args}
        length={length}
        active={active}
        onChange={(i) => {
          setActive(i);
          args.onChange?.(i);
        }}
        onCreate={() => {
          setLength((l) => l + 1);
          args.onCreate?.();
        }}
        onDelete={(i) => {
          setLength((l) => l - 1);
          args.onDelete?.(i);
        }}
      />
    );
  },
} satisfies Meta<typeof DropList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Item 2" }));
    await expect(args.onChange).toHaveBeenCalledWith(1);
    await userEvent.click(canvas.getByRole("button", { name: "Add item" }));
    await expect(args.onCreate).toHaveBeenCalledTimes(1);
    await expect(canvas.getByRole("button", { name: "Item 4" })).toBeInTheDocument();
    // Hover reveals the delete ("-") button for that item.
    const first = canvas.getByRole("button", { name: "Item 1" });
    await userEvent.hover(first);
    // (scope to the item: recently hovered items keep their "-" visible for 1s)
    await userEvent.click(await within(first.parentElement!).findByRole("button", { name: "Remove item 1" }));
    await expect(args.onDelete).toHaveBeenCalledWith(0);
  },
};

export const Empty: Story = { args: { length: 0 } };

export const MaxReached: Story = {
  args: { length: 3, maxItems: 3 },
  play: async ({ canvasElement, args }) => {
    const add = within(canvasElement).getByRole("button", { name: "Add item" });
    await expect(add).toBeDisabled();
    await userEvent.click(add, { pointerEventsCheck: 0 });
    await expect(args.onCreate).not.toHaveBeenCalled();
  },
};

/** `length` above `maxItems` is also treated as full (`>=`, not `===`). */
export const OverMax: Story = {
  args: { length: 4, maxItems: 3 },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button", { name: "Add item" })).toBeDisabled();
  },
};

/** Keyboard: focusing an item reveals its delete button. */
export const KeyboardDelete: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: "Item 1" })).toHaveFocus();
    const remove = await canvas.findByRole("button", { name: "Remove item 1" });
    remove.focus();
    await userEvent.keyboard("{Enter}");
    await expect(args.onDelete).toHaveBeenCalledWith(0);
  },
};
