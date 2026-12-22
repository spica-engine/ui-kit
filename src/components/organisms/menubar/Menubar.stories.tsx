import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import Menubar, { TypeMenubar, TypeMenubarMenu } from "./Menubar";

const onNew = fn();
const onUndo = fn();

const useMenus = (): TypeMenubarMenu[] => {
  const [wrap, setWrap] = useState(true);
  const [ruler, setRuler] = useState(false);
  return [
    {
      label: "File",
      items: [
        { label: "New", shortcut: "⌘N", onSelect: onNew },
        { label: "Open…", shortcut: "⌘O" },
        {
          type: "submenu",
          label: "Open recent",
          items: [
            { label: "Notes.txt" },
            { label: "Summary.txt" },
            { type: "separator" },
            { label: "Clear list" },
          ],
        },
        { type: "separator" },
        { label: "Save", shortcut: "⌘S" },
        { label: "Print…", shortcut: "⌘P", disabled: true },
      ],
    },
    {
      label: "Edit",
      items: [
        { label: "Undo", shortcut: "⌘Z", onSelect: onUndo },
        { label: "Redo", shortcut: "⇧⌘Z" },
        { type: "separator" },
        { label: "Cut", shortcut: "⌘X" },
        { label: "Copy", shortcut: "⌘C" },
        { label: "Paste", shortcut: "⌘V" },
      ],
    },
    {
      label: "View",
      items: [
        { type: "checkbox", label: "Word wrap", checked: wrap, onCheckedChange: setWrap },
        { type: "checkbox", label: "Show ruler", checked: ruler, onCheckedChange: setRuler },
        { type: "separator" },
        {
          type: "submenu",
          label: "Zoom",
          items: [
            { label: "Zoom in", shortcut: "⌘+" },
            { label: "Zoom out", shortcut: "⌘-" },
            { label: "Actual size", shortcut: "⌘0" },
          ],
        },
      ],
    },
    {
      label: "Help",
      items: [{ label: "Keyboard shortcuts" }, { label: "About" }],
    },
  ];
};

const Demo = (args: Partial<TypeMenubar>) => {
  const menus = useMenus();
  return <Menubar {...args} menus={args.menus ?? menus} />;
};

const meta = {
  title: "Organisms/Menubar",
  component: Menubar,
  args: { "aria-label": "Editor", menus: [], onOpenChange: fn() },
  argTypes: { menus: { control: false } },
  render: ({ menus: _menus, ...args }) => <Demo {...args} />,
  decorators: [
    (Story) => (
      <div style={{ minHeight: 280 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Menubar>;

export default meta;
type Story = StoryObj<typeof meta>;

const top = (canvasElement: HTMLElement, name: string) =>
  within(canvasElement).getByRole("menuitem", { name });

export const Default: Story = {
  play: async ({ canvasElement }) => {
    onNew.mockClear();
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("menubar", { name: "Editor" })).toBeVisible();
    const file = top(canvasElement, "File");
    await expect(file).toHaveAttribute("aria-haspopup", "menu");
    await expect(file).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(file);
    const menu = await screen.findByRole("menu", { name: "File" });
    await expect(file).toHaveAttribute("aria-expanded", "true");
    await expect(file).toHaveAttribute("aria-controls", menu.id);

    // Moving the pointer across the bar switches the open menu.
    await userEvent.hover(top(canvasElement, "Edit"));
    await screen.findByRole("menu", { name: "Edit" });
    await expect(screen.queryByRole("menu", { name: "File" })).toBeNull();

    // Clicking the open menu's item closes it.
    await userEvent.click(top(canvasElement, "Edit"));
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());

    await userEvent.click(top(canvasElement, "File"));
    await userEvent.click(
      within(await screen.findByRole("menu", { name: "File" })).getByRole("menuitem", {
        name: /New/,
      })
    );
    await expect(onNew).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  },
};

/** Left / Right move along the bar and switch the open menu; Escape returns to the bar. */
export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    onUndo.mockClear();
    const file = top(canvasElement, "File");
    // One tab stop for the whole bar.
    await userEvent.tab();
    await expect(file).toHaveFocus();
    await expect(top(canvasElement, "Edit")).toHaveAttribute("tabindex", "-1");

    await userEvent.keyboard("{ArrowRight}");
    const edit = top(canvasElement, "Edit");
    await expect(edit).toHaveFocus();
    await userEvent.keyboard("{End}");
    await expect(top(canvasElement, "Help")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(file).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}{Home}");
    await expect(file).toHaveFocus();

    // Down opens the menu on its first item.
    await userEvent.keyboard("{ArrowDown}");
    const fileMenu = await screen.findByRole("menu", { name: "File" });
    await waitFor(() =>
      expect(within(fileMenu).getByRole("menuitem", { name: /New/ })).toHaveFocus()
    );

    // Right switches to the next menu (Edit) with its first item focused.
    await userEvent.keyboard("{ArrowRight}");
    const editMenu = await screen.findByRole("menu", { name: "Edit" });
    await waitFor(() =>
      expect(within(editMenu).getByRole("menuitem", { name: /Undo/ })).toHaveFocus()
    );
    await expect(edit).toHaveAttribute("aria-expanded", "true");

    // Left goes back.
    await userEvent.keyboard("{ArrowLeft}");
    await screen.findByRole("menu", { name: "File" });

    // Escape closes and returns focus to the bar item.
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await expect(file).toHaveFocus();

    // Up opens on the last enabled item; Enter selects and returns to the bar.
    await userEvent.keyboard("{ArrowRight}{ArrowUp}");
    const edit2 = await screen.findByRole("menu", { name: "Edit" });
    await waitFor(() =>
      expect(within(edit2).getByRole("menuitem", { name: /Paste/ })).toHaveFocus()
    );
    await userEvent.keyboard("{Home}{Enter}");
    await expect(onUndo).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await expect(edit).toHaveFocus();
  },
};

/** Submenus keep Right / Left for themselves; checkbox items stay open when toggled. */
export const SubmenusAndCheckboxes: Story = {
  play: async ({ canvasElement }) => {
    const view = top(canvasElement, "View");
    view.focus();
    await userEvent.keyboard("{Enter}");
    const menu = await screen.findByRole("menu", { name: "View" });
    const wrap = within(menu).getByRole("menuitemcheckbox", { name: "Word wrap" });
    await waitFor(() => expect(wrap).toHaveFocus());
    await expect(wrap).toHaveAttribute("aria-checked", "true");
    await userEvent.keyboard(" ");
    await waitFor(() =>
      expect(
        within(screen.getByRole("menu", { name: "View" })).getByRole("menuitemcheckbox", {
          name: "Word wrap",
        })
      ).toHaveAttribute("aria-checked", "false")
    );

    await userEvent.keyboard("{End}");
    const zoom = within(screen.getByRole("menu", { name: "View" })).getByRole("menuitem", {
      name: /Zoom/,
    });
    await expect(zoom).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    const sub = await screen.findByRole("menu", { name: "Zoom" });
    await waitFor(() =>
      expect(within(sub).getByRole("menuitem", { name: /Zoom in/ })).toHaveFocus()
    );
    // Left closes only the submenu.
    await userEvent.keyboard("{ArrowLeft}");
    await waitFor(() => expect(screen.queryByRole("menu", { name: "Zoom" })).toBeNull());
    await expect(zoom).toHaveFocus();
    await expect(screen.getByRole("menu", { name: "View" })).toBeVisible();
    // Left again moves to the previous menu.
    await userEvent.keyboard("{ArrowLeft}");
    await screen.findByRole("menu", { name: "Edit" });
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  },
};

export const DisabledMenu: Story = {
  args: {
    menus: [
      { label: "File", items: [{ label: "New" }] },
      { label: "Edit", items: [{ label: "Undo" }], disabled: true },
      { label: "Help", items: [{ label: "About" }] },
    ],
  },
  render: (args) => <Menubar {...args} />,
  play: async ({ canvasElement }) => {
    top(canvasElement, "File").focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(top(canvasElement, "Help")).toHaveFocus();
    await expect(top(canvasElement, "Edit")).toHaveAttribute("aria-disabled", "true");
  },
};

/** Items wrap onto a second row in a narrow container; long labels end in an ellipsis. */
export const NarrowContainer: Story = {
  args: {
    menus: [
      { label: "File", items: [{ label: "New" }] },
      { label: "Edit", items: [{ label: "Undo" }] },
      { label: "A menu with a remarkably long label", items: [{ label: "Item" }] },
      { label: "Window", items: [{ label: "Minimise" }] },
      { label: "Help", items: [{ label: "About" }] },
    ],
  },
  render: (args) => <Menubar {...args} />,
  decorators: [
    (Story) => (
      <div style={{ width: 200 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const bar = within(canvasElement).getByRole("menubar");
    await expect(bar.getBoundingClientRect().width).toBeLessThanOrEqual(201);
    await expect(bar.scrollWidth).toBeLessThanOrEqual(bar.clientWidth + 1);
  },
};

export const DarkTheme: Story = {
  globals: { theme: "dark" },
  play: async ({ canvasElement }) => {
    await userEvent.click(top(canvasElement, "View"));
    await screen.findByRole("menu", { name: "View" });
  },
};

/** Right to left: ArrowLeft moves to the next item, visually. */
export const RTL: Story = {
  globals: { direction: "rtl" },
  play: async ({ canvasElement }) => {
    top(canvasElement, "File").focus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(top(canvasElement, "Edit")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await screen.findByRole("menu", { name: "Edit" });
    await userEvent.keyboard("{ArrowLeft}");
    await screen.findByRole("menu", { name: "View" });
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(top(canvasElement, "View")).toHaveFocus());
  },
};
