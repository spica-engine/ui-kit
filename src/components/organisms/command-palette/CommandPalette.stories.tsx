import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within, screen } from "storybook/test";
import CommandPalette, { fuzzyMatch, TypeCommand, useCommandPaletteHotkey } from "./CommandPalette";
import Button from "../../atoms/button/Button";

const go = fn();

const commands: TypeCommand[] = [
  { id: "b-customers", group: "Collections", label: "Customers", icon: "folder", onSelect: () => go("customers") },
  { id: "b-orders", group: "Collections", label: "Orders", icon: "folder", onSelect: () => go("orders") },
  { id: "b-invoices", group: "Collections", label: "Invoices", icon: "folder", keywords: ["billing"], onSelect: () => go("invoices") },
  { id: "f-send", group: "Scripts", label: "sendMail", icon: "codeTags", description: "Triggered by orders/create", onSelect: () => go("sendMail") },
  { id: "f-sync", group: "Scripts", label: "syncStripe", icon: "codeTags", onSelect: () => go("syncStripe") },
  { id: "a-new-collection", group: "Actions", label: "Create collection", icon: "plus", shortcut: "N", onSelect: () => go("new-collection") },
  { id: "a-theme", group: "Actions", label: "Toggle dark mode", icon: "moon", onSelect: () => go("theme") },
  { id: "a-logout", group: "Actions", label: "Log out", icon: "logout", onSelect: () => go("logout") },
];

const meta = {
  title: "Organisms/CommandPalette",
  component: CommandPalette,
  args: { commands, open: true, onOpenChange: fn() },
} satisfies Meta<typeof CommandPalette>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args }) => {
    const input = await screen.findByRole("combobox", { name: "Search commands" });
    await waitFor(() => expect(input).toHaveFocus());
    await userEvent.type(input, "ord");
    const first = screen.getAllByRole("option")[0];
    await expect(first).toHaveTextContent("Orders");
    await expect(input).toHaveAttribute("aria-activedescendant", first.id);
    await userEvent.keyboard("{Enter}");
    await expect(go).toHaveBeenCalledWith("orders");
    await expect(args.onOpenChange).toHaveBeenCalledWith(false);
  },
};

/** Fuzzy matching ("snml" finds sendMail), keywords ("billing" finds Invoices). */
export const FuzzyAndKeywords: Story = {
  play: async () => {
    const input = await screen.findByRole("combobox");
    await waitFor(() => expect(input).toHaveFocus());
    await userEvent.type(input, "snml");
    await expect(screen.getAllByRole("option")[0]).toHaveTextContent("sendMail");
    await userEvent.clear(input);
    await userEvent.type(input, "billing");
    await expect(screen.getAllByRole("option")[0]).toHaveTextContent("Invoices");
    await userEvent.clear(input);
    await userEvent.type(input, "zzzz");
    await expect(screen.getByText("No results")).toBeVisible();
    // Unit checks of the scorer.
    await expect(fuzzyMatch("cus", "Customers").score).toBeGreaterThan(fuzzyMatch("cus", "Discuss").score);
    await expect(fuzzyMatch("xyz", "Customers").score).toBe(-1);
  },
};

export const ArrowKeys: Story = {
  play: async () => {
    const input = await screen.findByRole("combobox");
    await waitFor(() => expect(input).toHaveFocus());
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await expect(screen.getAllByRole("option")[2]).toHaveAttribute("aria-selected", "true");
    await userEvent.keyboard("{ArrowUp}{ArrowUp}{ArrowUp}");
    // Wraps to the last option.
    const options = screen.getAllByRole("option");
    await expect(options[options.length - 1]).toHaveAttribute("aria-selected", "true");
    void input;
  },
};

const HotkeyDemo = () => {
  const [open, setOpen] = useCommandPaletteHotkey();
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open palette (⌘K / Ctrl+K)</Button>
      <CommandPalette commands={commands} open={open} onOpenChange={setOpen} />
    </>
  );
};

/** ⌘K / Ctrl+K toggles the palette; Escape closes it. */
export const Hotkey: Story = {
  args: { open: false },
  render: () => <HotkeyDemo />,
  play: async ({ canvasElement }) => {
    within(canvasElement).getByRole("button", { name: /Open palette/ }).focus();
    await userEvent.keyboard("{Control>}k{/Control}");
    await screen.findByRole("combobox");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("combobox")).not.toBeInTheDocument());
  },
};
