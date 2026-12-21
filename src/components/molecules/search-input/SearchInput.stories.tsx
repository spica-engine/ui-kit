import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import SearchInput, { TypeSearchInput } from "./SearchInput";

const onSubmit = fn();

const Controlled = (args: Partial<TypeSearchInput>) => {
  const [value, setValue] = useState(args.value ?? "");
  return <SearchInput {...args} value={value} onChange={setValue} onSubmit={onSubmit} />;
};

const meta = {
  title: "Molecules/SearchInput",
  component: SearchInput,
  args: { value: "", onChange: fn(), placeholder: "Search entries" },
  render: (args) => <Controlled {...args} />,
} satisfies Meta<typeof SearchInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const box = canvas.getByRole("searchbox", { name: "Search entries" });
    await userEvent.type(box, "invoice{Enter}");
    await expect(onSubmit).toHaveBeenCalledWith("invoice");
    // Clear button empties the box and keeps focus in it.
    await userEvent.click(canvas.getByRole("button", { name: "Clear search" }));
    await expect(box).toHaveValue("");
    await expect(box).toHaveFocus();
    // Escape clears too.
    await userEvent.type(box, "abc{Escape}");
    await expect(box).toHaveValue("");
  },
};

export const Loading: Story = { args: { value: "inv", loading: true } };

export const FillWidth: Story = {
  args: { width: "fill" },
  decorators: [
    (Story) => (
      <div style={{ width: 480 }}>
        <Story />
      </div>
    ),
  ],
};
