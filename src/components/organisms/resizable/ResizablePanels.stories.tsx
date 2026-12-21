import type { Meta, StoryObj } from "@storybook/react-vite";
import { ReactNode } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import ResizablePanels, { ResizablePanel } from "./ResizablePanels";
import ScrollArea from "../../atoms/scroll-area/ScrollArea";

const Box = ({ children }: { children: ReactNode }) => (
  <div
    style={{
      height: "100%",
      padding: 12,
      boxSizing: "border-box",
      background: "var(--color-surface)",
      color: "var(--color-text-primary)",
      fontSize: 13,
      overflowWrap: "anywhere",
    }}
  >
    {children}
  </div>
);

const frame = (height = 260) => (Story: () => ReactNode) => (
  <div
    style={{
      height,
      maxWidth: 720,
      border: "1px solid var(--color-border)",
      borderRadius: 6,
      overflow: "hidden",
    }}
  >
    <Story />
  </div>
);

const meta = {
  title: "Organisms/ResizablePanels",
  component: ResizablePanels,
  args: { direction: "horizontal", onSizesChange: fn(), children: null },
  argTypes: {
    direction: { control: "inline-radio", options: ["horizontal", "vertical"] },
    children: { control: false },
  },
  decorators: [frame()],
} satisfies Meta<typeof ResizablePanels>;

export default meta;
type Story = StoryObj<typeof meta>;

const sizeOf = (canvas: HTMLElement, index: number) =>
  Number(
    (canvas.querySelectorAll("[data-panel-size]")[index] as HTMLElement).dataset.panelSize
  );

export const Default: Story = {
  render: (args) => (
    <ResizablePanels {...args}>
      <ResizablePanel defaultSize={25} minSize={15} maxSize={40} label="sidebar">
        <Box>Sidebar</Box>
      </ResizablePanel>
      <ResizablePanel minSize={30} label="content">
        <Box>Content</Box>
      </ResizablePanel>
      <ResizablePanel defaultSize={25} minSize={10}>
        <Box>Details</Box>
      </ResizablePanel>
    </ResizablePanels>
  ),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const handle = canvas.getByRole("separator", { name: "Resize sidebar" });
    await expect(handle).toHaveAttribute("aria-orientation", "vertical");
    await expect(handle).toHaveAttribute("aria-valuenow", "25");
    await expect(handle).toHaveAttribute("aria-valuemin", "15");
    await expect(handle).toHaveAttribute("aria-valuemax", "40");
    const controlled = canvasElement.querySelector(`#${CSS.escape(handle.getAttribute("aria-controls")!)}`);
    await expect(controlled).toHaveTextContent("Sidebar");

    // Arrow keys: 2% per step, Shift = 10%.
    await userEvent.tab();
    await expect(handle).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(handle).toHaveAttribute("aria-valuenow", "27");
    await expect(args.onSizesChange).toHaveBeenLastCalledWith([27, 48, 25]);
    await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    await expect(handle).toHaveAttribute("aria-valuenow", "17");

    // Home / End jump to the bounds.
    await userEvent.keyboard("{Home}");
    await expect(handle).toHaveAttribute("aria-valuenow", "15");
    await userEvent.keyboard("{End}");
    await expect(handle).toHaveAttribute("aria-valuenow", "40");
    await expect(sizeOf(canvasElement, 1)).toBe(35);

    // Double-click resets the pair to its default proportions.
    await userEvent.dblClick(handle);
    await expect(handle).toHaveAttribute("aria-valuenow", "25");

    // The second handle is named after the panel before it.
    await expect(canvas.getByRole("separator", { name: "Resize content" })).toBeInTheDocument();
  },
};

export const Vertical: Story = {
  args: { direction: "vertical" },
  decorators: [frame(320)],
  render: (args) => (
    <ResizablePanels {...args}>
      <ResizablePanel defaultSize={60} minSize={20}>
        <Box>Editor</Box>
      </ResizablePanel>
      <ResizablePanel minSize={20} label="output">
        <Box>Output</Box>
      </ResizablePanel>
    </ResizablePanels>
  ),
  play: async ({ canvasElement }) => {
    const handle = within(canvasElement).getByRole("separator", { name: "Resize panel 1" });
    await expect(handle).toHaveAttribute("aria-orientation", "horizontal");
    handle.focus();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await expect(handle).toHaveAttribute("aria-valuenow", "64");
    await userEvent.keyboard("{ArrowUp}");
    await expect(handle).toHaveAttribute("aria-valuenow", "62");
    // Left/right do nothing on a horizontal separator.
    await userEvent.keyboard("{ArrowRight}");
    await expect(handle).toHaveAttribute("aria-valuenow", "62");
  },
};

/** Dragging with the pointer (pointer capture keeps the drag going outside the handle). */
export const PointerDrag: Story = {
  render: (args) => (
    <ResizablePanels {...args}>
      <ResizablePanel defaultSize={50} minSize={20} maxSize={80}>
        <Box>Left</Box>
      </ResizablePanel>
      <ResizablePanel>
        <Box>Right</Box>
      </ResizablePanel>
    </ResizablePanels>
  ),
  play: async ({ canvasElement }) => {
    const handle = within(canvasElement).getByRole("separator");
    const group = handle.parentElement as HTMLElement;
    const rect = handle.getBoundingClientRect();
    const width = group.getBoundingClientRect().width - rect.width;
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const opts = { bubbles: true, pointerId: 1, button: 0, isPrimary: true, clientY: y };
    handle.dispatchEvent(new PointerEvent("pointerdown", { ...opts, clientX: x }));
    handle.dispatchEvent(new PointerEvent("pointermove", { ...opts, clientX: x + width * 0.1 }));
    handle.dispatchEvent(new PointerEvent("pointerup", { ...opts, clientX: x + width * 0.1 }));
    await waitFor(() => expect(handle).toHaveAttribute("aria-valuenow", "60"));

    // Dragging past maxSize stops at the bound.
    const r2 = handle.getBoundingClientRect();
    const x2 = r2.left + r2.width / 2;
    handle.dispatchEvent(new PointerEvent("pointerdown", { ...opts, clientX: x2 }));
    handle.dispatchEvent(new PointerEvent("pointermove", { ...opts, clientX: x2 + width }));
    handle.dispatchEvent(new PointerEvent("pointerup", { ...opts, clientX: x2 + width }));
    await waitFor(() => expect(handle).toHaveAttribute("aria-valuenow", "80"));
  },
};

/** Sizes are saved in localStorage under `storageKey` and restored on mount. */
export const Persisted: Story = {
  args: { storageKey: "storybook-resizable-demo" },
  render: (args) => (
    <ResizablePanels {...args}>
      <ResizablePanel defaultSize={30}>
        <Box>Saved</Box>
      </ResizablePanel>
      <ResizablePanel>
        <Box>Layout</Box>
      </ResizablePanel>
    </ResizablePanels>
  ),
  beforeEach: () => {
    localStorage.setItem("storybook-resizable-demo", JSON.stringify([45, 55]));
    return () => localStorage.removeItem("storybook-resizable-demo");
  },
  play: async ({ canvasElement }) => {
    const handle = within(canvasElement).getByRole("separator");
    await expect(handle).toHaveAttribute("aria-valuenow", "45");
    handle.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(JSON.parse(localStorage.getItem("storybook-resizable-demo")!)).toEqual([47, 53]);
  },
};

/** Groups nest; long content scrolls inside a ScrollArea. */
export const Nested: Story = {
  decorators: [frame(360)],
  render: (args) => (
    <ResizablePanels {...args}>
      <ResizablePanel defaultSize={30} minSize={20} label="navigation">
        <ScrollArea aria-label="Navigation items" style={{ height: "100%" }}>
          <Box>
            {Array.from({ length: 30 }, (_, i) => (
              <div key={i} style={{ padding: "4px 0" }}>
                Entry {i + 1}
              </div>
            ))}
          </Box>
        </ScrollArea>
      </ResizablePanel>
      <ResizablePanel>
        <ResizablePanels direction="vertical">
          <ResizablePanel defaultSize={70} minSize={20} label="main area">
            <Box>Main area with a long unbroken word: Loremipsumdolorsitametconsecteturadipiscing</Box>
          </ResizablePanel>
          <ResizablePanel minSize={10}>
            <Box>Console</Box>
          </ResizablePanel>
        </ResizablePanels>
      </ResizablePanel>
    </ResizablePanels>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("separator")).toHaveLength(2);
    await expect(canvas.getByRole("separator", { name: "Resize main area" })).toHaveAttribute(
      "aria-orientation",
      "horizontal"
    );
  },
};

/** Dark theme. */
export const DarkTheme: Story = { ...Default, globals: { theme: "dark" }, play: undefined };
