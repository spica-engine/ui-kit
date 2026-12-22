import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import TreeView, { TreeNode } from "./TreeView";

const files: TreeNode[] = [
  {
    id: "documents",
    label: "Documents",
    icon: "folder",
    children: [
      {
        id: "reports",
        label: "Reports",
        icon: "folder",
        children: [
          { id: "q1", label: "Q1 summary.pdf", icon: "fileDocument" },
          { id: "q2", label: "Q2 summary.pdf", icon: "fileDocument" },
        ],
      },
      { id: "budget", label: "Budget.xlsx", icon: "fileDocument" },
      { id: "notes", label: "Notes.txt", icon: "fileDocument" },
    ],
  },
  {
    id: "pictures",
    label: "Pictures",
    icon: "folder",
    children: [
      { id: "beach", label: "Beach.jpg", icon: "fileDocument" },
      { id: "mountains", label: "Mountains.jpg", icon: "fileDocument" },
    ],
  },
  { id: "music", label: "Music", icon: "folder", children: [] },
  { id: "readme", label: "Readme.md", icon: "fileDocument" },
];

const meta = {
  title: "Organisms/TreeView",
  component: TreeView,
  args: {
    items: files,
    "aria-label": "Files",
    selectionMode: "single",
    defaultExpanded: ["documents"],
    onSelectionChange: fn(),
    onExpandedChange: fn(),
  },
  argTypes: {
    selectionMode: { control: "inline-radio", options: ["none", "single", "multiple"] },
    items: { control: false },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 320 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TreeView>;

export default meta;
type Story = StoryObj<typeof meta>;

const item = (root: HTMLElement, name: string | RegExp) => within(root).getByRole("treeitem", { name });

/** Arrow keys move and open/close, Home/End jump, Enter/Space select, `*` opens siblings. */
export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const tree = within(canvasElement).getByRole("tree", { name: "Files" });
    const documents = item(tree, "Documents");
    await expect(documents).toHaveAttribute("aria-expanded", "true");
    await expect(documents).toHaveAttribute("aria-level", "1");
    await expect(documents).toHaveAttribute("aria-posinset", "1");
    await expect(documents).toHaveAttribute("aria-setsize", "4");
    await expect(documents).toHaveAttribute("aria-selected", "false");
    await expect(item(tree, "Readme.md")).not.toHaveAttribute("aria-expanded");
    await expect(item(tree, "Reports")).toHaveAttribute("aria-level", "2");

    // A single tab stop.
    await userEvent.tab();
    await expect(documents).toHaveFocus();
    await expect(within(tree).getAllByRole("treeitem").filter((i) => i.tabIndex === 0)).toHaveLength(1);

    await userEvent.keyboard("{ArrowDown}");
    await expect(item(tree, "Reports")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(item(tree, "Reports")).toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard("{ArrowRight}");
    await expect(item(tree, "Q1 summary.pdf")).toHaveFocus();
    await expect(item(tree, "Q1 summary.pdf")).toHaveAttribute("aria-level", "3");
    await userEvent.keyboard("{ArrowLeft}");
    await expect(item(tree, "Reports")).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(item(tree, "Reports")).toHaveAttribute("aria-expanded", "false");
    await userEvent.keyboard("{ArrowLeft}");
    await expect(documents).toHaveFocus();

    await userEvent.keyboard("{End}");
    await expect(item(tree, "Readme.md")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(item(tree, "Readme.md")).toHaveAttribute("aria-selected", "true");
    await expect(args.onSelectionChange).toHaveBeenLastCalledWith(["readme"]);
    await userEvent.keyboard("{Home}");
    await expect(documents).toHaveFocus();
    await userEvent.keyboard(" ");
    await expect(documents).toHaveAttribute("aria-selected", "true");
    await expect(item(tree, "Readme.md")).toHaveAttribute("aria-selected", "false");

    // `*` expands every sibling of the focused item.
    await userEvent.keyboard("*");
    await expect(item(tree, "Pictures")).toHaveAttribute("aria-expanded", "true");
    await expect(item(tree, "Beach.jpg")).toBeVisible();
  },
};

/** Typing focuses the next item whose label starts with the typed text. */
export const TypeAhead: Story = {
  play: async ({ canvasElement }) => {
    const tree = within(canvasElement).getByRole("tree");
    item(tree, "Documents").focus();
    await userEvent.keyboard("p");
    await expect(item(tree, "Pictures")).toHaveFocus();
    await userEvent.keyboard("r");
    await new Promise((r) => setTimeout(r, 600));
    await userEvent.keyboard("n");
    await expect(item(tree, "Notes.txt")).toHaveFocus();
    await new Promise((r) => setTimeout(r, 600));
    await userEvent.keyboard("re");
    await expect(item(tree, "Readme.md")).toHaveFocus();
  },
};

/** Clicking a row selects it; clicking the chevron toggles it. */
export const Mouse: Story = {
  play: async ({ canvasElement }) => {
    const tree = within(canvasElement).getByRole("tree");
    await userEvent.click(within(item(tree, "Budget.xlsx")).getByText("Budget.xlsx"));
    await expect(item(tree, "Budget.xlsx")).toHaveAttribute("aria-selected", "true");
    await expect(item(tree, "Budget.xlsx")).toHaveFocus();
    const pictures = item(tree, "Pictures");
    await userEvent.click(pictures.querySelector("[class*='chevron']")!);
    await expect(pictures).toHaveAttribute("aria-expanded", "true");
  },
};

/** Multiple selection uses checkboxes (`aria-checked`); parents show a mixed state. */
export const MultiSelect: Story = {
  args: { selectionMode: "multiple", defaultExpanded: ["documents", "reports"] },
  play: async ({ canvasElement, args }) => {
    const tree = within(canvasElement).getByRole("tree");
    await expect(tree).toHaveAttribute("aria-multiselectable", "true");
    const q1 = item(tree, "Q1 summary.pdf");
    q1.focus();
    await userEvent.keyboard(" ");
    await expect(q1).toHaveAttribute("aria-checked", "true");
    await expect(item(tree, "Reports")).toHaveAttribute("aria-checked", "mixed");
    await expect(item(tree, "Documents")).toHaveAttribute("aria-checked", "mixed");

    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect(item(tree, "Reports")).toHaveAttribute("aria-checked", "true");

    // Checking a parent checks all its descendants.
    item(tree, "Documents").focus();
    await userEvent.keyboard(" ");
    await expect(item(tree, "Documents")).toHaveAttribute("aria-checked", "true");
    await expect(item(tree, "Notes.txt")).toHaveAttribute("aria-checked", "true");
    await expect(args.onSelectionChange).toHaveBeenLastCalledWith(
      expect.arrayContaining(["documents", "reports", "q1", "q2", "budget", "notes"])
    );
    // ...and unchecking clears them.
    await userEvent.keyboard(" ");
    await expect(item(tree, "Q2 summary.pdf")).toHaveAttribute("aria-checked", "false");
    await expect(item(tree, "Documents")).toHaveAttribute("aria-checked", "false");
  },
};

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Nodes with `hasChildren` load on first expand; a spinner row shows meanwhile. */
export const LazyLoading: Story = {
  args: {
    defaultExpanded: [],
    items: [
      { id: "a", label: "Folder A", icon: "folder", hasChildren: true },
      { id: "b", label: "Folder B", icon: "folder", hasChildren: true },
      { id: "broken", label: "Unreachable folder", icon: "folder", hasChildren: true },
    ],
    loadChildren: async (node: TreeNode) => {
      await delay(300);
      if (node.id === "broken") throw new Error("Network error");
      return [1, 2, 3].map((n) => ({
        id: `${node.id}-${n}`,
        label: `${node.label} / Item ${n}`,
        icon: n === 1 ? "folder" : "fileDocument",
        hasChildren: n === 1,
      }));
    },
  },
  play: async ({ canvasElement }) => {
    const tree = within(canvasElement).getByRole("tree");
    const a = item(tree, "Folder A");
    a.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(a).toHaveAttribute("aria-expanded", "true");
    await expect(a).toHaveAttribute("aria-busy", "true");
    // A visual spinner row plus a polite live region for screen readers.
    await expect(within(tree).getByText("Loading…")).toBeVisible();
    const live = within(canvasElement).getByRole("status");
    await expect(live).toHaveTextContent("Loading…");
    await waitFor(() => expect(item(tree, "Folder A / Item 1")).toBeVisible());
    await expect(a).not.toHaveAttribute("aria-busy");
    await expect(live).toHaveTextContent("");
    await userEvent.keyboard("{ArrowRight}");
    await expect(item(tree, "Folder A / Item 1")).toHaveFocus();
    await expect(item(tree, "Folder A / Item 1")).toHaveAttribute("aria-setsize", "3");

    // A failed load shows an error row; collapsing and expanding retries.
    item(tree, "Unreachable folder").focus();
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(within(tree).getByText("Could not load items")).toBeVisible());
    await expect(item(tree, "Unreachable folder")).toHaveAccessibleDescription("Could not load items");
    await expect(live).toHaveTextContent("Could not load items");
  },
};

/** No selection: Enter/Space and clicks toggle branches. */
export const NoSelection: Story = {
  args: { selectionMode: "none", onItemActivate: fn() },
  play: async ({ canvasElement, args }) => {
    const tree = within(canvasElement).getByRole("tree");
    const pictures = item(tree, "Pictures");
    await expect(pictures).not.toHaveAttribute("aria-selected");
    pictures.focus();
    await userEvent.keyboard("{Enter}");
    await expect(pictures).toHaveAttribute("aria-expanded", "true");
    await expect(args.onItemActivate).toHaveBeenCalledWith(expect.objectContaining({ id: "pictures" }));
    await userEvent.click(within(pictures).getByText("Pictures"));
    await expect(pictures).toHaveAttribute("aria-expanded", "false");
  },
};

/** Fully controlled expansion and selection. */
export const Controlled: Story = {
  render: (args) => {
    const [expanded, setExpanded] = useState<string[]>(["pictures"]);
    const [selected, setSelected] = useState<string[]>(["beach"]);
    return (
      <div style={{ display: "grid", gap: 8, overflowWrap: "anywhere" }}>
        <TreeView
          {...args}
          expanded={expanded}
          onExpandedChange={setExpanded}
          selected={selected}
          onSelectionChange={setSelected}
        />
        <output>Selected: {selected.join(", ") || "none"}</output>
        <button type="button" onClick={() => setExpanded([])}>
          Collapse all
        </button>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tree = canvas.getByRole("tree");
    // The tab stop starts on the selected item.
    await expect(item(tree, "Beach.jpg")).toHaveAttribute("tabindex", "0");
    item(tree, "Beach.jpg").focus();
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect(canvas.getByText("Selected: mountains")).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Collapse all" }));
    await expect(item(tree, "Pictures")).toHaveAttribute("aria-expanded", "false");
    await expect(item(tree, "Pictures")).toHaveAttribute("tabindex", "0");
  },
};

/** Disabled nodes are focusable (so they can be discovered) but not selectable. */
export const DisabledItems: Story = {
  args: {
    items: [
      { id: "one", label: "Available" },
      { id: "two", label: "Unavailable", disabled: true },
      { id: "three", label: "Also available" },
    ],
  },
  play: async ({ canvasElement }) => {
    const tree = within(canvasElement).getByRole("tree");
    item(tree, "Available").focus();
    await userEvent.keyboard("{ArrowDown}");
    const disabled = item(tree, "Unavailable");
    await expect(disabled).toHaveFocus();
    await expect(disabled).toHaveAttribute("aria-disabled", "true");
    await userEvent.keyboard("{Enter}");
    await expect(disabled).toHaveAttribute("aria-selected", "false");
  },
};

/** `renderLabel` customises the label; long labels end in an ellipsis with a `title`. */
export const CustomLabelAndLongText: Story = {
  args: {
    defaultExpanded: ["long"],
    items: [
      {
        id: "long",
        label: "A folder with an extraordinarily long name that cannot possibly fit in the sidebar",
        icon: "folder",
        children: [
          { id: "word", label: "Averyveryverylongfilenamewithoutanyspacesatallthatkeepsgoing.txt" },
          { id: "badge", label: "Pinned item" },
        ],
      },
    ],
    renderLabel: (node: TreeNode) =>
      node.id === "badge" ? (
        <>
          {node.label} <span style={{ color: "var(--color-text-secondary)" }}>(3)</span>
        </>
      ) : (
        node.label
      ),
  },
  decorators: [
    (Story) => (
      <div style={{ width: 220 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const tree = within(canvasElement).getByRole("tree");
    await expect(tree.scrollWidth).toBeLessThanOrEqual(tree.clientWidth + 1);
    const label = within(tree).getByTitle(/^A folder with an extraordinarily long name/);
    await expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
    await expect(item(tree, "Pinned item (3)")).toBeInTheDocument();
  },
};

export const DarkTheme: Story = {
  args: { selectionMode: "multiple", defaultExpanded: ["documents", "reports"], defaultSelected: ["q1"] },
  globals: { theme: "dark" },
};

export const DarkThemeSingle: Story = {
  args: { defaultSelected: ["budget"] },
  globals: { theme: "dark" },
};

export const Compact: Story = {
  args: { defaultExpanded: ["documents", "reports"] },
  globals: { density: "compact" },
};

/** In right-to-left layouts Left opens a branch and Right closes it (visual direction). */
export const RTL: Story = {
  args: { defaultExpanded: [] },
  globals: { direction: "rtl" },
  play: async ({ canvasElement }) => {
    const tree = within(canvasElement).getByRole("tree");
    const documents = item(tree, "Documents");
    documents.focus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(documents).toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard("{ArrowLeft}");
    await expect(item(tree, "Reports")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(documents).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(documents).toHaveAttribute("aria-expanded", "false");
  },
};
