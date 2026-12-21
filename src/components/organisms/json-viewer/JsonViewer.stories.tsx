import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import JsonViewer from "./JsonViewer";
import { countLabel, formatJsonPath, jsonKind, searchJson, valueToClipboardText } from "./jsonTree";

const sample = {
  id: "a1b2c3",
  title: "Quarterly report",
  published: true,
  rating: 4.5,
  archivedAt: null,
  tags: ["finance", "summary", "draft"],
  author: { name: "Ada Lovelace", email: "ada@example.com", "display name": "Ada" },
  sections: [
    { heading: "Introduction", words: 320 },
    { heading: "Results", words: 1280 },
  ],
  notes:
    "A very long note that should wrap onto several lines instead of pushing the viewer wider than its container. " +
    "Supercalifragilisticexpialidocious-words-without-spaces-also-need-to-break-somewhere-sensible.",
};

const meta = {
  title: "Organisms/JsonViewer",
  component: JsonViewer,
  args: { value: sample, label: "Document" },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 560 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof JsonViewer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tree = canvas.getByRole("tree", { name: "Document" });
    const items = () => within(tree).getAllByRole("treeitem");
    // Root expanded, children collapsed.
    await expect(items()[0]).toHaveAttribute("aria-expanded", "true");
    const tags = within(tree).getByRole("treeitem", { name: /^tags\s*:\s*array\s*3 items$/ });
    await expect(tags).toHaveAttribute("aria-expanded", "false");
    await expect(tags).toHaveTextContent("[…]3 items");
    await expect(within(tree).getByRole("treeitem", { name: /^author\s*:\s*object\s*3 keys$/ })).toHaveTextContent(
      "{…}3 keys"
    );
    await expect(tags).toHaveAttribute("aria-level", "2");

    // Keyboard: focus the root, move down, open with Right, enter with Right, back with Left.
    items()[0].focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(within(tree).getByRole("treeitem", { name: /^id\s*:\s*"a1b2c3"$/ })).toHaveFocus();
    tags.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(tags).toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard("{ArrowRight}");
    const first = within(tree).getByRole("treeitem", { name: /^0\s*:\s*"finance"$/ });
    await expect(first).toHaveFocus();
    await expect(first).toHaveAttribute("aria-level", "3");
    await expect(first).toHaveAttribute("tabindex", "0");
    await userEvent.keyboard("{ArrowLeft}");
    await expect(tags).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(tags).toHaveAttribute("aria-expanded", "false");
    await userEvent.keyboard("{Home}");
    await expect(items()[0]).toHaveFocus();
    await userEvent.keyboard("{End}");
    await expect(items()[items().length - 1]).toHaveFocus();

    // Only one item is in the tab order.
    await expect(items().filter((i) => i.getAttribute("tabindex") === "0")).toHaveLength(1);

    // Expand / collapse all.
    await userEvent.click(canvas.getByRole("button", { name: "Expand all" }));
    await expect(within(tree).getByRole("treeitem", { name: /^heading\s*:\s*"Results"$/ })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Collapse all" }));
    await expect(within(tree).queryByRole("treeitem", { name: /^heading\s*:\s*"Results"$/ })).not.toBeInTheDocument();
    await expect(items()[0]).toHaveAttribute("aria-expanded", "true");

    // Clicking a row toggles it.
    await userEvent.click(within(tree).getByRole("treeitem", { name: /^author\s*:\s*object\s*3 keys$/ }));
    await expect(within(tree).getByRole("treeitem", { name: /^display name\s*:\s*"Ada"$/ })).toBeVisible();
  },
};

export const WithSearch: Story = {
  args: { searchable: true, defaultExpandDepth: 0 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tree = canvas.getByRole("tree");
    await expect(within(tree).getAllByRole("treeitem")).toHaveLength(1);
    await userEvent.type(canvas.getByRole("searchbox", { name: "Search keys and values" }), "results");
    // Ancestors of a match open automatically and the match is highlighted.
    await waitFor(() => expect(tree.querySelectorAll("mark").length).toBe(1));
    await expect(within(tree).getByRole("treeitem", { name: /^heading\s*:\s*"Results"$/ })).toBeVisible();
    await expect(canvas.getByText("1 match")).toBeVisible();
  },
};

export const Copy: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tree = canvas.getByRole("tree");
    within(tree).getByRole("treeitem", { name: /^author\s*:\s*object\s*3 keys$/ }).focus();
    await userEvent.click(canvas.getByRole("button", { name: "Copy path" }));
    await waitFor(() =>
      expect(canvas.getByText(/^Copied path \$\.author$|^Copy failed$/)).toBeInTheDocument()
    );
    // Inline (mouse) buttons carry the node's path in their name; keyboard users use the toolbar.
    await expect(tree.querySelector('[aria-label="Copy value of $.author"]')).toHaveAttribute("tabindex", "-1");
  },
};

const big = Array.from({ length: 250 }, (_, i) => ({ index: i, label: `Item ${i}` }));

/** 250 items: the first 100 render, then "Show 100 more". */
export const LargeArray: Story = {
  args: { value: big, defaultExpandDepth: 1, maxHeight: 320, label: "Items" },
  play: async ({ canvasElement }) => {
    const tree = within(canvasElement).getByRole("tree");
    // root + 100 + "more" row
    await expect(within(tree).getAllByRole("treeitem")).toHaveLength(102);
    const more = within(tree).getByRole("treeitem", { name: /Show 100 more/ });
    await expect(more).toHaveTextContent("(150 hidden)");
    more.focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(within(tree).getByRole("treeitem", { name: /^100\s*:\s*object\s*2 keys$/ })).toHaveFocus());
    await expect(within(tree).getByRole("treeitem", { name: /Show 50 more/ })).toBeInTheDocument();
  },
};

export const Primitives: Story = {
  args: {
    value: { text: "hello", count: 42, negative: -3.5, yes: true, no: false, nothing: null, empty: {}, list: [] },
    label: "Primitives",
  },
};

export const RootPrimitive: Story = { args: { value: "Just a string", label: "String value" } };

export const NamedRoot: Story = { args: { value: sample.author, rootName: "author", toolbar: false } };

export const DeepExpanded: Story = {
  args: { value: { a: { b: { c: { d: { e: "deep" } } } } }, defaultExpandDepth: 10, label: "Deep" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("treeitem", { name: /^e\s*:\s*"deep"$/ })).toHaveAttribute(
      "aria-level",
      "6"
    );
  },
};

/** Unit checks of the pure helpers. */
export const HelperCases: Story = {
  args: { value: [] },
  play: async () => {
    await expect(formatJsonPath([])).toBe("$");
    await expect(formatJsonPath(["users", 0, "name"])).toBe("$.users[0].name");
    await expect(formatJsonPath(["first name", "$x"])).toBe('$["first name"].$x');
    await expect(countLabel([1])).toBe("1 item");
    await expect(countLabel({ a: 1, b: 2 })).toBe("2 keys");
    await expect(jsonKind(null)).toBe("null");
    await expect(jsonKind([])).toBe("array");
    await expect(jsonKind(1)).toBe("number");
    await expect(valueToClipboardText("raw")).toBe("raw");
    await expect(valueToClipboardText({ a: 1 })).toBe('{\n  "a": 1\n}');
    const r = searchJson({ a: { b: "find me" }, c: ["x", "FIND"] }, "find", (p) => JSON.stringify(p));
    await expect(r.count).toBe(2);
    await expect([...r.ancestors].sort()).toEqual(['["a"]', '["c"]', "[]"].sort());
  },
};

/** Dark theme (axe checks contrast here too). */
export const DarkTheme: Story = {
  args: {
    value: { ...sample, count: 3, missing: null, flag: false },
    defaultExpandDepth: 3,
    searchable: true,
  },
  globals: { theme: "dark" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("searchbox"), "ada");
    await waitFor(() => expect(canvasElement.querySelectorAll("mark").length).toBeGreaterThan(0));
    within(canvas.getByRole("tree")).getAllByRole("treeitem")[2].focus();
  },
};
