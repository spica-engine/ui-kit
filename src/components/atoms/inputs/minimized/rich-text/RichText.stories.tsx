import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import RichTextMinimizedInput from "./RichText";

/** Renders stored HTML; clicking opens a Lexical editor with Cancel / Save in a popover. */
const meta = {
  title: "Atoms/Inputs/Minimized/RichTextMinimizedInput",
  component: RichTextMinimizedInput,
  args: {
    value: "<p>Hello <b>rich</b> text</p>",
    placeHolder: "Write something…",
    onChange: fn(),
    onSave: fn(),
    onCancel: fn(),
  },
  argTypes: {
    value: { control: "text", description: "HTML string" },
    placeHolder: { control: "text" },
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    useEffect(() => setValue(args.value), [args.value]);
    return (
      <div style={{ width: 320 }}>
        <RichTextMinimizedInput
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
} satisfies Meta<typeof RichTextMinimizedInput>;

export default meta;
type Story = StoryObj<typeof meta>;

const openEditor = async (canvasElement: HTMLElement, text: string | RegExp) => {
  await userEvent.click(within(canvasElement).getByText(text));
  return waitFor(() => {
    const el = document.querySelector("[data-popover-content]");
    if (!el) throw new Error("popover not open");
    return el as HTMLElement;
  });
};

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("rich")).toBeInTheDocument();
  },
};

export const Empty: Story = {
  args: { value: "" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Write something…")).toBeInTheDocument();
  },
};

export const EditAndSave: Story = {
  args: { value: "" },
  play: async ({ canvasElement, args }) => {
    const popover = await openEditor(canvasElement, "Write something…");
    const editor = await waitFor(() => {
      const el = popover.querySelector('[contenteditable="true"]');
      if (!el) throw new Error("editor not ready");
      return el as HTMLElement;
    });
    await userEvent.click(editor);
    await userEvent.type(editor, "Typed");
    await userEvent.click(within(popover).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(args.onSave).toHaveBeenCalledWith(expect.stringContaining("Typed")));
    await expect(args.onChange).toHaveBeenCalledWith(expect.stringContaining("Typed"));
  },
};

/** Keyboard: Enter on the focused cell opens the editor. */
export const KeyboardOpen: Story = {
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("button");
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(document.querySelector("[data-popover-content]")).not.toBeNull());
  },
};

export const Cancel: Story = {
  play: async ({ canvasElement, args }) => {
    const popover = await openEditor(canvasElement, "rich");
    await userEvent.click(within(popover).getByRole("button", { name: "Cancel" }));
    await expect(args.onCancel).toHaveBeenCalledTimes(1);
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};
