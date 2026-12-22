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
    description: { control: "text", description: "Helper text below the fields" },
    errorMessage: { control: "text", description: "Shown instead of the description, in danger colour" },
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
    const street = canvas.getByRole("textbox", { name: "Street" });
    await expect(street).toHaveValue("Main St");
    await userEvent.type(street, "!");
    await waitFor(() =>
      expect(args.onChange).toHaveBeenLastCalledWith(expect.objectContaining({ street: "Main St!" }))
    );
    const verified = canvas.getByRole("switch", { name: "Verified" });
    await userEvent.click(verified);
    await waitFor(() =>
      expect(args.onChange).toHaveBeenLastCalledWith(expect.objectContaining({ verified: true }))
    );
    // Keyboard: Space toggles the focused switch.
    verified.focus();
    await userEvent.keyboard(" ");
    await waitFor(() =>
      expect(args.onChange).toHaveBeenLastCalledWith(expect.objectContaining({ verified: false }))
    );
    // Collapse the nested object
    const toggle = canvas.getByRole("button", { name: "Collapse Geo" });
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(canvas.queryByDisplayValue("41")).toBeNull();
  },
};

export const Empty: Story = {
  args: { value: undefined },
};

export const WithDescription: Story = {
  args: { description: "Postal address of the office." },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("group", { name: "Address" })).toHaveAccessibleDescription(
      "Postal address of the office."
    );
  },
};

export const WithError: Story = {
  args: { errorMessage: "Street is required", description: "ignored when error is set" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Street is required")).toBeInTheDocument();
    await expect(canvas.queryByText("ignored when error is set")).toBeNull();
  },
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
