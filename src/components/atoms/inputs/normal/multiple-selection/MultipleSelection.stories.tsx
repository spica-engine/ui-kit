import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import MultipleSelectionInput from "./MultipleSelection";

const meta = {
  title: "Atoms/Inputs/Normal/MultipleSelectionInput",
  component: MultipleSelectionInput,
  args: {
    label: "Tags",
    options: ["react", "vue", "svelte", "angular"],
    value: [],
    onChange: fn(),
  },
  argTypes: {
    label: { control: "text" },
    options: { control: "object" },
    value: { control: "object" },
    description: { control: "text" },
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    useEffect(() => setValue(args.value), [args.value]);
    return (
      <div style={{ width: 360 }}>
        <MultipleSelectionInput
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
} satisfies Meta<typeof MultipleSelectionInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    // Clicking the field opens the dropdown (BaseInput focus -> selectRef.toggleDropdown).
    await userEvent.click(within(canvasElement).getByText("Tags"));
    await userEvent.click(await screen.findByText("vue"));
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(["vue"]));
    await userEvent.click(await screen.findByText("svelte"));
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(["vue", "svelte"]));
    // Chips have named remove buttons.
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Remove vue" }));
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(["svelte"]));
  },
};

export const Populated: Story = {
  args: { value: ["react", "svelte"] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("react")).toBeInTheDocument();
    await expect(canvas.getByText("svelte")).toBeInTheDocument();
  },
};

export const WithDescription: Story = {
  args: { description: "Pick one or more frameworks." },
};
