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
    value: { control: "text", description: "Initial HTML (only read on mount)" },
    description: { control: "text" },
    placeHolder: { control: "text" },
  },
  parameters: {
    a11y: {
      // KNOWN BUG: the Lexical contenteditable has no accessible name (axe aria-input-field-name,
      // LexicalContent.tsx:39); toolbar dropdowns' aria-label omits their visible text
      // (axe label-content-name-mismatch, ToolbarPlugin.tsx:158 and :229-243).
      // Field header text also fails color-contrast.
      test: "todo",
    },
  },
  decorators: [(Story) => <div style={{ width: 520 }}><Story /></div>],
} satisfies Meta<typeof RichTextInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const editor = canvasElement.querySelector('[contenteditable="true"]') as HTMLElement;
    await expect(editor).toHaveTextContent("Hello world");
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

export const WithDescription: Story = {
  args: { description: "Supports headings, lists and links." },
};
