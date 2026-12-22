import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import RichTextInput from "./RichText";

const meta = {
  title: "Atoms/Inputs/Normal/RichTextInput",
  component: RichTextInput,
  args: {
    headerProps: { label: "Content", icon: "formatAlignCenter" },
    value: "<p>Hello <b>world</b></p>",
    onChange: fn(),
  },
  argTypes: {
    headerProps: { control: "object" },
    value: { control: "text", description: "HTML value (changes after mount are applied too)" },
    description: { control: "text" },
    placeHolder: { control: "text" },
  },
  decorators: [(Story) => <div style={{ width: 520 }}><Story /></div>],
} satisfies Meta<typeof RichTextInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const editor = canvas.getByRole("textbox", { name: "Content" });
    await expect(editor).toHaveTextContent("Hello world");
    // Toolbar buttons are named correctly (the code button was labelled "Format Underline").
    await expect(canvas.getByRole("button", { name: "Format Code" })).toBeInTheDocument();
    await expect(canvas.getAllByRole("button", { name: "Format Underline" })).toHaveLength(1);
    await userEvent.click(editor);
    await userEvent.keyboard("!");
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(expect.stringContaining("!")));
  },
};

export const Empty: Story = {
  args: { value: undefined, placeHolder: "Write something…" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Write something…")).toBeInTheDocument();
  },
};

/** A `value` change after mount is applied to the editor. */
export const ControlledValue: Story = {
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return (
      <>
        <button type="button" onClick={() => setValue("<p>Replaced</p>")}>
          Replace
        </button>
        <RichTextInput {...args} value={value} />
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Replace" }));
    await waitFor(() =>
      expect(canvas.getByRole("textbox", { name: "Content" })).toHaveTextContent("Replaced")
    );
  },
};

export const WithDescription: Story = {
  args: { description: "Supports headings, lists and links." },
};
