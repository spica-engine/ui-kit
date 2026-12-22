import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within, screen } from "storybook/test";
import DropdownMenu, { ContextMenu, TypeMenuEntry } from "./DropdownMenu";
import Button from "../../atoms/button/Button";
import Icon from "../../atoms/icon/Icon";

const onRename = fn();
const onDuplicate = fn();
const onDelete = fn();

const items: TypeMenuEntry[] = [
  { label: "Rename", icon: "rename", shortcut: "F2", onSelect: onRename },
  { label: "Duplicate", icon: "contentCopy", shortcut: "⌘D", onSelect: onDuplicate },
  { label: "Export as JSON", icon: "download", disabled: true },
  { type: "separator" },
  { label: "Delete", icon: "delete", danger: true, onSelect: onDelete },
];

const meta = {
  title: "Molecules/DropdownMenu",
  component: DropdownMenu,
  args: {
    items,
    children: <Button>Actions</Button>,
    onOpenChange: fn(),
  },
  argTypes: {
    children: { control: false },
    items: { control: false },
  },
  decorators: [
    (Story) => (
      <div style={{ padding: 24, minHeight: 320 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DropdownMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("button", { name: "Actions" });
    await expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    await userEvent.click(trigger);
    const menu = await screen.findByRole("menu", { name: "Actions" });
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(within(menu).getByRole("menuitem", { name: /Duplicate/ }));
    await expect(onDuplicate).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
  },
};

/** Arrow keys move, disabled items are skipped, Escape returns focus to the trigger. */
export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("button", { name: "Actions" });
    trigger.focus();
    await userEvent.keyboard("{ArrowDown}");
    const menu = await screen.findByRole("menu");
    const rename = within(menu).getByRole("menuitem", { name: /Rename/ });
    await waitFor(() => expect(rename).toHaveFocus());
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    // "Export as JSON" is disabled, so focus jumps to Delete.
    await expect(within(menu).getByRole("menuitem", { name: /Delete/ })).toHaveFocus();
    await userEvent.keyboard("{Home}");
    await expect(rename).toHaveFocus();
    // Type-ahead.
    await userEvent.keyboard("d");
    await expect(within(menu).getByRole("menuitem", { name: /Duplicate/ })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    await expect(trigger).toHaveFocus();
  },
};

export const OutsideClickCloses: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Actions" }));
    await screen.findByRole("menu");
    await userEvent.pointer({ keys: "[MouseLeft]", target: document.body, coords: { x: 600, y: 300 } });
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
  },
};

const CheckboxDemo = () => {
  const [cols, setCols] = useState({ title: true, price: true, createdAt: false });
  return (
    <DropdownMenu
      keepOpenOnSelect
      items={[
        { type: "label", label: "Visible columns" },
        ...(Object.keys(cols) as (keyof typeof cols)[]).map((key) => ({
          type: "checkbox" as const,
          label: key,
          checked: cols[key],
          onCheckedChange: (v: boolean) => setCols((c) => ({ ...c, [key]: v })),
        })),
      ]}
    >
      <Button variant="icon" aria-label="Columns">
        <Icon name="viewList" />
      </Button>
    </DropdownMenu>
  );
};

/** Checkbox items toggle without closing the menu. */
export const CheckboxItems: Story = {
  render: () => <CheckboxDemo />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Columns" }));
    const menu = await screen.findByRole("menu");
    const createdAt = within(menu).getByRole("menuitemcheckbox", { name: "createdAt" });
    await expect(createdAt).toHaveAttribute("aria-checked", "false");
    await userEvent.click(createdAt);
    await expect(createdAt).toHaveAttribute("aria-checked", "true");
    await expect(screen.getByRole("menu")).toBeVisible();
  },
};

const onMove = fn();

export const Submenu: Story = {
  args: {
    items: [
      { label: "Open", icon: "external" },
      {
        type: "submenu",
        label: "Move to",
        icon: "folder",
        items: [
          { label: "Archive", onSelect: () => onMove("archive") },
          { label: "Drafts", onSelect: () => onMove("drafts") },
        ],
      },
      { type: "separator" },
      { label: "Delete", icon: "delete", danger: true },
    ],
  },
  play: async ({ canvasElement }) => {
    within(canvasElement).getByRole("button", { name: "Actions" }).focus();
    await userEvent.keyboard("{ArrowDown}");
    await screen.findByRole("menu");
    await userEvent.keyboard("{ArrowDown}{ArrowRight}");
    const sub = await screen.findByRole("menu", { name: "Move to" });
    await waitFor(() => expect(within(sub).getByRole("menuitem", { name: "Archive" })).toHaveFocus());
    await userEvent.keyboard("{ArrowLeft}");
    await waitFor(() => expect(screen.queryByRole("menu", { name: "Move to" })).not.toBeInTheDocument());
    await expect(screen.getByRole("menuitem", { name: /Move to/ })).toHaveFocus();
    // Pointer: hover opens the submenu, clicking an entry selects it and closes everything.
    await userEvent.hover(screen.getByRole("menuitem", { name: /Move to/ }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Drafts" }));
    await expect(onMove).toHaveBeenCalledWith("drafts");
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
  },
};

export const WithDescriptions: Story = {
  args: {
    items: [
      { label: "Public", icon: "eye", description: "Anyone with the link can view it." },
      { label: "Private", icon: "lock", description: "Only invited members can view it." },
    ],
  },
};

const onCopy = fn();

/** Right-click (or Shift+F10) on the area opens a menu at the pointer. */
export const Context: Story = {
  render: () => (
    <ContextMenu
      aria-label="Row actions"
      items={[
        { label: "Copy id", icon: "contentCopy", onSelect: onCopy },
        { label: "Delete row", icon: "delete", danger: true },
      ]}
    >
      <div
        tabIndex={0}
        style={{
          width: 320,
          padding: 24,
          border: "1px dashed var(--color-border-mid)",
          borderRadius: 8,
          color: "var(--color-text-secondary)",
        }}
      >
        Right-click this row
      </div>
    </ContextMenu>
  ),
  play: async ({ canvasElement }) => {
    const area = within(canvasElement).getByText("Right-click this row");
    await userEvent.pointer({ keys: "[MouseRight]", target: area });
    const menu = await screen.findByRole("menu", { name: "Row actions" });
    await userEvent.click(within(menu).getByRole("menuitem", { name: /Copy id/ }));
    await expect(onCopy).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
  },
};
