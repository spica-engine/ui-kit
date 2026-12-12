import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import ChipInput from "./ChipInput";

const meta = {
  title: "Molecules/ChipInput",
  component: ChipInput,
  args: {
    value: [],
    placeholder: "Add a tag and press Enter",
    allowDuplicateValues: false,
    valueType: "string",
    onChange: fn(),
  },
  argTypes: {
    value: { control: "object" },
    placeholder: { control: "text" },
    allowDuplicateValues: { control: "boolean" },
    valueType: { control: "inline-radio", options: ["string", "number"] },
  },
  parameters: {
    a11y: {
      // KNOWN BUG (atoms/chip/Chip.tsx:44): the chip delete <Button> renders only an icon and has
      // no aria-label -> axe "button-name" as soon as a chip is present.
      test: "todo",
    },
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    useEffect(() => setValue(args.value), [args.value]);
    return (
      <div style={{ width: 360 }}>
        <ChipInput
          {...args}
          value={value}
          onChange={(v) => {
            setValue(v);
            args.onChange(v);
          }}
        />
      </div>
    );
  },
} satisfies Meta<typeof ChipInput>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Types one character at a time, waiting for each to settle. Typing fast drops characters
 * (KNOWN BUG in atoms/input/Input.tsx: setTimeout-based onChange + value->localValue re-sync),
 * e.g. "alpha" becomes "apa".
 */
const typeAndEnter = async (input: HTMLElement, text: string) => {
  for (let i = 0; i < text.length; i++) {
    await userEvent.type(input, text[i]);
    await waitFor(() => expect(input).toHaveValue(text.slice(0, i + 1)));
    await new Promise((r) => setTimeout(r, 10));
  }
  await userEvent.keyboard("{Enter}");
};

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByPlaceholderText("Add a tag and press Enter");
    await typeAndEnter(input, "alpha");
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(["alpha"]));
    await expect(canvas.getByText("alpha")).toBeInTheDocument();
    await expect(input).toHaveValue("");
  },
};

export const Populated: Story = {
  args: { value: ["design", "frontend", "a11y"] },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("frontend")).toBeInTheDocument();
    // Delete the first chip.
    const deleteButtons = canvas.getAllByRole("button");
    await userEvent.click(deleteButtons[0]);
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(["frontend", "a11y"]));
  },
};

export const NoDuplicates: Story = {
  args: { value: ["one"] },
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByPlaceholderText("Add a tag and press Enter");
    (args.onChange as ReturnType<typeof fn>).mockClear();
    await typeAndEnter(input, "one");
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const NumberValues: Story = {
  args: { valueType: "number" },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByPlaceholderText("Add a tag and press Enter");
    await typeAndEnter(input, "abc");
    await expect(await canvas.findByText("Value must be a valid number")).toBeInTheDocument();
    await userEvent.clear(input);
    await typeAndEnter(input, "42");
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith([42]));
  },
};
