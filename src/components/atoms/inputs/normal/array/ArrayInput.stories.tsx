import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import ArrayInput from "./ArrayInput";

const meta = {
  title: "Atoms/Inputs/Normal/ArrayInput",
  component: ArrayInput,
  args: {
    title: "Phone numbers",
    propertyKey: "phones",
    items: { type: "string", title: "Phone", properties: {} },
    value: ["+90 555 000 00 00"],
    onChange: fn(),
  },
  argTypes: {
    title: { control: "text" },
    description: { control: "text" },
    errorMessage: { control: "text" },
    minItems: { control: "number", description: "Rows can't be removed below this count (min 1)" },
    maxItems: { control: "number", description: "Hides the Add button when reached" },
    items: { control: "object", description: "Schema of each item (rendered via useInputRepresenter)" },
    value: { control: "object" },
    propertyKey: { control: "text" },
  },
  parameters: {
    // KNOWN BUG: nested StringInput header text fails color-contrast (shared token issue).
    a11y: { config: { rules: [{ id: "color-contrast", enabled: false }] } },
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    useEffect(() => setValue(args.value), [args.value]);
    return (
      <div style={{ width: 420 }}>
        <ArrayInput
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
} satisfies Meta<typeof ArrayInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /add item/i }));
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(["+90 555 000 00 00", ""]));
    const remove = await canvas.findByRole("button", { name: "Remove item 1" });
    await userEvent.click(remove);
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(["+90 555 000 00 00"]));
  },
};

/** With an empty value the component seeds one default item on mount. */
export const Empty: Story = {
  args: { value: [] },
  play: async ({ args }) => {
    await waitFor(() => expect(args.onChange).toHaveBeenCalledWith([""]));
  },
};

export const NumberItems: Story = {
  args: {
    title: "Scores",
    propertyKey: "scores",
    items: { type: "number", title: "Score", properties: {} },
    value: [10, 20],
  },
};

export const MaxItemsReached: Story = {
  args: { maxItems: 2, value: ["a", "b"] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole("button", { name: /add item/i })).toBeNull();
  },
};

export const WithDescription: Story = {
  args: { description: "Add one or more phone numbers." },
};

export const WithError: Story = {
  args: { errorMessage: "At least one phone number is required" },
};
