import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import ScrollArea from "./ScrollArea";

const items = Array.from({ length: 40 }, (_, i) => `Item ${i + 1}`);

const List = ({ count = 40 }: { count?: number }) => (
  <ul style={{ margin: 0, padding: 8, listStyle: "none" }}>
    {items.slice(0, count).map((item) => (
      <li
        key={item}
        style={{ padding: "6px 4px", borderBottom: "1px solid var(--color-border)" }}
      >
        {item}
      </li>
    ))}
  </ul>
);

const frame = { border: "1px solid var(--color-border)", borderRadius: 6, width: 280 };

const meta = {
  title: "Atoms/ScrollArea",
  component: ScrollArea,
  args: {
    "aria-label": "Item list",
    maxHeight: 200,
    direction: "vertical",
    shadows: true,
    children: <List />,
  },
  argTypes: {
    direction: { control: "inline-radio", options: ["vertical", "horizontal", "both"] },
    children: { control: false },
  },
  decorators: [
    (Story) => (
      <div style={frame}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ScrollArea>;

export default meta;
type Story = StoryObj<typeof meta>;

const getRoot = (viewport: HTMLElement) => viewport.parentElement as HTMLElement;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const region = canvas.getByRole("region", { name: "Item list" });
    await expect(region).toHaveAttribute("tabindex", "0");
    const root = getRoot(region);
    // At the top: only the bottom shadow.
    await waitFor(() => expect(root).toHaveAttribute("data-shadow-bottom"));
    await expect(root).not.toHaveAttribute("data-shadow-top");

    // The region is reachable with Tab (so the keyboard can scroll it).
    await userEvent.tab();
    await expect(region).toHaveFocus();
    region.scrollTop = 80;
    region.dispatchEvent(new Event("scroll"));
    await waitFor(() => expect(root).toHaveAttribute("data-shadow-top"));

    // Scrolled to the bottom: the bottom shadow goes away.
    region.scrollTop = region.scrollHeight;
    region.dispatchEvent(new Event("scroll"));
    await waitFor(() => expect(root).not.toHaveAttribute("data-shadow-bottom"));
  },
};

/** Content that fits: no shadows and no extra tab stop. */
export const NoOverflow: Story = {
  args: { children: <List count={3} /> },
  play: async ({ canvasElement }) => {
    const region = within(canvasElement).getByRole("region", { name: "Item list" });
    await expect(region).not.toHaveAttribute("tabindex");
    await expect(getRoot(region)).not.toHaveAttribute("data-shadow-bottom");
  },
};

/** Shadows appear when content grows past the max height (ResizeObserver). */
export const GrowingContent: Story = {
  render: function Render(args) {
    const [count, setCount] = useState(3);
    return (
      <>
        <button type="button" onClick={() => setCount((c) => c + 10)}
          style={{ margin: 8, maxWidth: "calc(100% - 16px)", overflowWrap: "anywhere" }}
        >
          Add items
        </button>
        <ScrollArea {...args}>
          <List count={count} />
        </ScrollArea>
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const region = canvas.getByRole("region", { name: "Item list" });
    await expect(getRoot(region)).not.toHaveAttribute("data-shadow-bottom");
    await userEvent.click(canvas.getByRole("button", { name: "Add items" }));
    await waitFor(() => expect(getRoot(region)).toHaveAttribute("data-shadow-bottom"));
    await expect(region).toHaveAttribute("tabindex", "0");
  },
};

export const Horizontal: Story = {
  args: {
    direction: "horizontal",
    maxHeight: undefined,
    "aria-label": "Tag list",
    children: (
      <div style={{ display: "flex", gap: 8, padding: 8 }}>
        {items.slice(0, 16).map((item) => (
          <span
            key={item}
            style={{
              padding: "4px 10px",
              border: "1px solid var(--color-border-mid)",
              borderRadius: 999,
              whiteSpace: "nowrap",
              flex: "none",
            }}
          >
            {item}
          </span>
        ))}
      </div>
    ),
  },
  play: async ({ canvasElement }) => {
    const region = within(canvasElement).getByRole("region", { name: "Tag list" });
    const root = getRoot(region);
    await waitFor(() => expect(root).toHaveAttribute("data-shadow-right"));
    await expect(root).not.toHaveAttribute("data-shadow-left");
    region.scrollLeft = 120;
    region.dispatchEvent(new Event("scroll"));
    await waitFor(() => expect(root).toHaveAttribute("data-shadow-left"));
  },
};

export const WithoutShadows: Story = { args: { shadows: false } };

/** Labelled by a visible heading instead of aria-label. */
export const LabelledByHeading: Story = {
  args: { "aria-label": undefined, "aria-labelledby": "scroll-heading" },
  render: (args) => (
    <>
      <h3 id="scroll-heading" style={{ margin: 8, fontSize: 13, overflowWrap: "anywhere" }}>
        Recent activity
      </h3>
      <ScrollArea {...args} />
    </>
  ),
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("region", { name: "Recent activity" })
    ).toBeInTheDocument();
  },
};

/** Dark theme. */
export const DarkTheme: Story = { globals: { theme: "dark" } };
