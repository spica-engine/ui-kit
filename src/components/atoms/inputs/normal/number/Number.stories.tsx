import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import NumberInput from "./Number";

const meta = {
  title: "Atoms/Inputs/Normal/NumberInput",
  component: NumberInput,
  args: {
    label: "Age",
    description: "",
    onChange: fn(),
  },
  argTypes: {
    label: { control: "text" },
    value: { control: "number" },
    description: { control: "text" },
    options: { control: "object", description: "When set, renders a Select of numbers" },
    iconName: { control: "text" },
    onChange: { description: "Called with the number, or undefined when cleared" },
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    useEffect(() => setValue(args.value), [args.value]);
    return (
      <div style={{ width: 360 }}>
        <NumberInput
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
} satisfies Meta<typeof NumberInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByPlaceholderText("Enter Age");
    await expect(input).toHaveAttribute("type", "number");
    await expect(within(canvasElement).getByRole("spinbutton", { name: "Age" })).toBe(input);
    await expect(within(canvasElement).queryByText("number")).toBeNull();
    // Placeholder is not monospace.
    await expect(getComputedStyle(input, "::placeholder").fontFamily).not.toMatch(/mono/i);
    await userEvent.type(input, "4");
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(4));
    await userEvent.type(input, "2");
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(42));
    await userEvent.clear(input);
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(undefined));
  },
};

export const Populated: Story = {
  args: { value: 7 },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByPlaceholderText("Enter Age")).toHaveValue(7);
  },
};

export const WithDescription: Story = {
  args: { description: "Must be a positive integer." },
};

export const WithOptions: Story = {
  args: { options: [1, 2, 3, 5, 8], value: 1 },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByText("1"));
    await userEvent.click(await screen.findByText("5"));
    await waitFor(() => expect(args.onChange).toHaveBeenCalledWith(5));
  },
};

/** Controlled + fast typing: no characters are dropped. */
export const RapidTyping: Story = {
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByPlaceholderText("Enter Age");
    await userEvent.type(input, "12345");
    await waitFor(() => expect(input).toHaveValue(12345));
  },
};
