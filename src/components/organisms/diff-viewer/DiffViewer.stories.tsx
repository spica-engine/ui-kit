import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import DiffViewer from "./DiffViewer";
import { collapseUnchanged, diffLines, diffStats, splitLines, toDiffText, toSplitRows } from "./diff";

const before = {
  name: "Starter plan",
  price: 10,
  currency: "EUR",
  features: ["Email support", "1 project"],
  active: true,
};

const after = {
  name: "Starter plan",
  price: 12,
  currency: "EUR",
  features: ["Email support", "3 projects", "Custom domain"],
  active: true,
};

const meta = {
  title: "Organisms/DiffViewer",
  component: DiffViewer,
  args: { before, after, label: "Plan changes", onModeChange: fn() },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 760 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DiffViewer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const table = canvas.getByRole("table", { name: "Plan changes" });
    // Changes are announced with text, not colour alone.
    await expect(within(table).getAllByText("removed")).toHaveLength(2);
    await expect(within(table).getAllByText("added")).toHaveLength(3);
    await expect(canvas.getByText("+3")).toBeVisible();
    // Switch to side by side.
    await userEvent.click(canvas.getByRole("button", { name: "Split" }));
    await expect(args.onModeChange).toHaveBeenCalledWith("split");
    await expect(canvas.getByRole("button", { name: "Split" })).toHaveAttribute("aria-pressed", "true");
    await expect(canvas.getByRole("columnheader", { name: "Before" })).toBeVisible();
    await expect(canvas.getByRole("columnheader", { name: "After" })).toBeVisible();
  },
};

export const Split: Story = { args: { defaultMode: "split" } };

const longText = Array.from({ length: 60 }, (_, i) => `line ${i + 1}`).join("\n");
const longChanged = longText.replace("line 10\n", "line ten\n").replace("line 50\n", "line fifty\n");

/** Unchanged runs collapse into expanders. */
export const WithContext: Story = {
  args: { before: longText, after: longChanged, contextLines: 3, label: "Text changes" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const gaps = canvas.getAllByRole("button", { name: /unchanged lines/ });
    await expect(gaps.map((g) => g.textContent)).toEqual([
      "⋯ Show 6 unchanged lines",
      "⋯ Show 33 unchanged lines",
      "⋯ Show 7 unchanged lines",
    ]);
    await expect(canvas.queryByText("line 1")).not.toBeInTheDocument();
    await userEvent.click(gaps[0]);
    await expect(canvas.getByText("line 1")).toBeVisible();
    await expect(canvas.getAllByRole("button", { name: /unchanged lines/ })).toHaveLength(2);
  },
};

export const Identical: Story = {
  args: { before: "same\ntext", after: "same\ntext" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("status")).toHaveTextContent("No differences.");
  },
};

export const TooLarge: Story = {
  args: { before: "a\nb\nc\nd", after: "w\nx\ny\nz", maxCells: 4 },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("status")).toHaveTextContent(/too large to compare/);
  },
};

export const LongLines: Story = {
  args: {
    before: "short\n" + "x".repeat(400),
    after: "short\n" + "x".repeat(380) + "-with-a-change-at-the-end-that-must-wrap",
    defaultMode: "split",
  },
};

export const TextAddedFromEmpty: Story = { args: { before: "", after: "first line\nsecond line" } };

/** Unit checks of the diff helpers (run as part of the story test). */
export const DiffCases: Story = {
  play: async () => {
    const types = (a: string, b: string) => diffLines(a, b)!.map((l) => `${l.type[0]}:${l.text}`);
    await expect(types("a\nb\nc", "a\nb\nc")).toEqual(["e:a", "e:b", "e:c"]);
    await expect(types("a\nb\nc", "a\nx\nc")).toEqual(["e:a", "r:b", "a:x", "e:c"]);
    await expect(types("", "x")).toEqual(["a:x"]);
    await expect(types("x", "")).toEqual(["r:x"]);
    await expect(types("a\nb\nc\nd", "b\nc\nd\ne")).toEqual(["r:a", "e:b", "e:c", "e:d", "a:e"]);
    // Line numbers on each side.
    const d = diffLines("a\nb\nc", "a\nc\nd")!;
    await expect(d.map((l) => [l.oldLine, l.newLine])).toEqual([
      [1, 1],
      [2, undefined],
      [3, 2],
      [undefined, 3],
    ]);
    await expect(diffStats(d)).toEqual({ added: 1, removed: 1, unchanged: 2 });
    // LCS keeps the longest common run.
    await expect(types("x\na\nb\ny", "a\nb\nz")).toEqual(["r:x", "e:a", "e:b", "r:y", "a:z"]);
    // Cap.
    await expect(diffLines("a\nb", "c\nd", { maxCells: 3 })).toBeNull();
    // Helpers.
    await expect(splitLines("a\r\nb\n")).toEqual(["a", "b"]);
    await expect(splitLines("")).toEqual([]);
    await expect(toDiffText({ b: 1, a: 2 }, true)).toBe('{\n  "a": 2,\n  "b": 1\n}');
    const split = toSplitRows(diffLines("a\nb\nc", "a\nx\ny\nc")!);
    await expect(split.map((r) => [r.left?.text, r.right?.text])).toEqual([
      ["a", "a"],
      ["b", "x"],
      [undefined, "y"],
      ["c", "c"],
    ]);
    const chunks = collapseUnchanged(diffLines("1\n2\n3\n4\n5\n6", "1\n2\n3\n4\n5\nX")!, 1);
    await expect(chunks.map((c) => [c.kind, c.lines.length])).toEqual([
      ["gap", 4],
      ["lines", 3],
    ]);
  },
};

/** Dark theme (axe checks contrast here too). */
export const DarkTheme: Story = {
  args: { before: longText, after: longChanged, contextLines: 2 },
  globals: { theme: "dark" },
};

export const DarkThemeSplit: Story = {
  args: { defaultMode: "split" },
  globals: { theme: "dark" },
};
