import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within, screen } from "storybook/test";
import AlertDialog, { useConfirm } from "./AlertDialog";
import Button from "../../atoms/button/Button";

const meta = {
  title: "Molecules/AlertDialog",
  component: AlertDialog,
  args: {
    open: true,
    title: "Publish 12 entries?",
    description: "They become visible to everyone who can read this collection.",
    onOpenChange: fn(),
    onConfirm: fn(),
  },
  argTypes: {
    tone: { control: "inline-radio", options: ["default", "danger"] },
    children: { control: false },
  },
} satisfies Meta<typeof AlertDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args }) => {
    const dialog = await screen.findByRole("alertdialog", { name: "Publish 12 entries?" });
    await expect(dialog).toHaveAccessibleDescription(
      "They become visible to everyone who can read this collection."
    );
    // Non-destructive: the confirm button gets initial focus.
    await waitFor(() => expect(within(dialog).getByRole("button", { name: "Confirm" })).toHaveFocus());
    await userEvent.click(within(dialog).getByRole("button", { name: "Confirm" }));
    await expect(args.onConfirm).toHaveBeenCalled();
    await expect(args.onOpenChange).toHaveBeenCalledWith(false);
  },
};

/** Destructive: red confirm button, focus starts on Cancel, Escape cancels. */
export const Danger: Story = {
  args: {
    tone: "danger",
    title: "Delete 3 entries?",
    description: "This cannot be undone.",
  },
  play: async ({ args }) => {
    const dialog = await screen.findByRole("alertdialog");
    await waitFor(() => expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus());
    await userEvent.keyboard("{Escape}");
    await expect(args.onOpenChange).toHaveBeenCalledWith(false);
    await expect(args.onConfirm).not.toHaveBeenCalled();
  },
};

/** The user has to type the name before Delete is enabled. */
export const TypeToConfirm: Story = {
  args: {
    tone: "danger",
    title: "Delete project “customers”?",
    description: "All 1,204 records are removed. This cannot be undone.",
    confirmText: "customers",
    confirmLabel: "Delete project",
  },
  play: async ({ args }) => {
    const dialog = await screen.findByRole("alertdialog");
    const del = within(dialog).getByRole("button", { name: "Delete project" });
    await expect(del).toBeDisabled();
    const input = within(dialog).getByRole("textbox", { name: /Type customers to confirm/ });
    await waitFor(() => expect(input).toHaveFocus());
    await userEvent.type(input, "customer");
    await expect(del).toBeDisabled();
    await userEvent.type(input, "s{Enter}");
    await expect(args.onConfirm).toHaveBeenCalledTimes(1);
  },
};

/** A failing async confirm keeps the dialog open and shows the server's message. */
export const AsyncError: Story = {
  args: {
    tone: "danger",
    title: "Delete function “sendMail”?",
    onConfirm: fn(
      () =>
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Function is used by 2 triggers.")), 150)
        )
    ),
  },
  play: async ({ args }) => {
    const dialog = await screen.findByRole("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Function is used by 2 triggers."
    );
    await expect(args.onOpenChange).not.toHaveBeenCalledWith(false);
  },
};

export const WithDetails: Story = {
  args: {
    tone: "danger",
    title: "Remove 2 identities?",
    description: "They lose access immediately.",
    children: (
      <ul style={{ margin: 0, paddingLeft: 18 }}>
        <li>alice@example.com</li>
        <li>bob@example.com</li>
      </ul>
    ),
  },
};

const onDeleted = fn();

const HookDemo = () => {
  const { confirm, dialog } = useConfirm();
  const [result, setResult] = useState("—");
  return (
    <>
      <Button
        onClick={async () => {
          const ok = await confirm({ title: "Discard changes?", tone: "danger", confirmLabel: "Discard" });
          setResult(ok ? "discarded" : "kept");
          if (ok) onDeleted();
        }}
      >
        Close editor
      </Button>
      <p>Result: {result}</p>
      {dialog}
    </>
  );
};

/** `useConfirm()` resolves to true or false. */
export const ImperativeHook: Story = {
  args: { open: false },
  render: () => <HookDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Close editor" }));
    await userEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    await expect(await canvas.findByText("Result: kept")).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Close editor" }));
    await userEvent.click(await screen.findByRole("button", { name: "Discard" }));
    await expect(await canvas.findByText("Result: discarded")).toBeInTheDocument();
    await expect(onDeleted).toHaveBeenCalled();
  },
};
