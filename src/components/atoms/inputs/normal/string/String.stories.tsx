import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import StringInput from "./String";

const meta = {
  title: "Atoms/Inputs/Normal/StringInput",
  component: StringInput,
  args: {
    label: "Name",
    value: "",
    description: "",
    onChange: fn(),
  },
  argTypes: {
    label: { control: "text", description: "Field title shown in the header" },
    value: { control: "text" },
    description: { control: "text", description: "Helper text below the input" },
    options: { control: "object", description: "When set, renders a Select instead of a text input" },
    iconName: { control: "text" },
    onChange: { description: "Called with the new string value" },
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    useEffect(() => setValue(args.value), [args.value]);
    return (
      <div style={{ width: 360 }}>
        <StringInput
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
} satisfies Meta<typeof StringInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByPlaceholderText("Enter Name");
    // The visible label is tied to the input; no debug type badge is rendered.
    await expect(within(canvasElement).getByRole("textbox", { name: "Name" })).toBe(input);
    await expect(within(canvasElement).queryByText("string")).toBeNull();
    await userEvent.type(input, "hello");
    await expect(args.onChange).toHaveBeenLastCalledWith("hello");
    await expect(input).toHaveValue("hello");
  },
};

export const Populated: Story = {
  args: { value: "Spica" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByPlaceholderText("Enter Name")).toHaveValue("Spica");
  },
};

export const WithDescription: Story = {
  args: { description: "Your display name, visible to other users." },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("textbox", { name: "Name" })).toHaveAccessibleDescription(
      "Your display name, visible to other users."
    );
  },
};

export const WithTypeBadge: Story = {
  args: { showTypeBadge: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("string")).toBeInTheDocument();
  },
};

export const WithOptions: Story = {
  args: { options: ["Draft", "Published", "Archived"], value: "Draft" },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByText("Draft"));
    await userEvent.click(await screen.findByText("Published"));
    await waitFor(() => expect(args.onChange).toHaveBeenCalledWith("Published"));
  },
};

export const WithoutLabel: Story = {
  args: { label: undefined, inputProps: { "aria-label": "Name", placeholder: "Type…" } },
};

/** Controlled + fast typing: no characters are dropped. */
export const RapidTyping: Story = {
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByPlaceholderText("Enter Name");
    await userEvent.type(input, "hello");
    await waitFor(() => expect(input).toHaveValue("hello"));
  },
};

/** The two states: empty (label only, no border) and filled (border, divider, value). */
export const EmptyAndFilled: Story = {
  render: () => {
    const [empty, setEmpty] = useState("");
    const [filled, setFilled] = useState("Spica");
    return (
      <div style={{ width: 400, display: "flex", flexDirection: "column", gap: 8 }}>
        <StringInput label="Name" value={empty} onChange={setEmpty} />
        <StringInput label="Title" value={filled} onChange={setFilled} />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const name = canvas.getByRole("textbox", { name: "Name" });
    const row = name.closest("[data-input-row]")!;
    await expect(row).not.toHaveAttribute("data-filled");
    await expect(canvas.getByRole("textbox", { name: "Title" }).closest("[data-input-row]")).toHaveAttribute(
      "data-filled"
    );
    await userEvent.type(name, "a");
    await expect(row).toHaveAttribute("data-filled");
  },
};
