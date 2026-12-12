import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import ObjectInput from "./ObjectInput";

const meta = {
  title: "Atoms/Inputs/Normal/ObjectInput",
  component: ObjectInput,
  args: {
    title: "Address",
    properties: {
      street: { type: "string", title: "Street" },
      number: { type: "number", title: "Number" },
      verified: { type: "boolean", title: "Verified" },
      geo: {
        type: "object",
        title: "Geo",
        properties: {
          lat: { type: "number", title: "Lat" },
          lng: { type: "number", title: "Lng" },
        },
      },
    },
    value: { street: "Main St", number: 12, verified: false, geo: { lat: 41, lng: 29 } },
    onChange: fn(),
  },
  argTypes: {
    title: { control: "text" },
    properties: { control: "object", description: "Schema; supports one level of nested objects" },
    value: { control: "object" },
    description: { control: "text", description: "Accepted but currently NOT rendered (known bug)" },
    errorMessage: { control: "text", description: "Accepted but currently NOT rendered (known bug)" },
  },
  parameters: {
    a11y: {
      // KNOWN BUG (ObjectInput.tsx:216,256): boolean toggles are role="switch" divs with no
      // accessible name, not focusable and without keyboard handling (axe aria-toggle-field-name);
      // the nested-object collapse <button> (line 188) is icon-only (axe button-name).
      test: "todo",
    },
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    useEffect(() => setValue(args.value), [args.value]);
    return (
      <div style={{ width: 420 }}>
        <ObjectInput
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
} satisfies Meta<typeof ObjectInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const street = canvas.getByDisplayValue("Main St");
    await userEvent.type(street, "!");
    await waitFor(() =>
      expect(args.onChange).toHaveBeenLastCalledWith(expect.objectContaining({ street: "Main St!" }))
    );
    const [verified] = canvas.getAllByRole("switch");
    await userEvent.click(verified);
    await waitFor(() =>
      expect(args.onChange).toHaveBeenLastCalledWith(expect.objectContaining({ verified: true }))
    );
    // Collapse the nested object
    const toggle = canvasElement.querySelector("button[aria-expanded]") as HTMLButtonElement;
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(canvas.queryByDisplayValue("41")).toBeNull();
  },
};

export const Empty: Story = {
  args: { value: undefined },
};

export const NestedEdit: Story = {
  play: async ({ canvasElement, args }) => {
    const lat = within(canvasElement).getByDisplayValue("41");
    await userEvent.clear(lat);
    await userEvent.type(lat, "40");
    await waitFor(() =>
      expect(args.onChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ geo: { lat: 40, lng: 29 } })
      )
    );
  },
};
