import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within, screen } from "storybook/test";
import Portal from "./Portal";
import Button from "../button/Button";

const meta = {
  title: "Atoms/Portal",
  component: Portal,
  args: { onClickOutside: fn(), children: null },
  argTypes: {
    className: { control: "text" },
    children: { control: false },
    additionalRefs: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Renders children into `document.body` and registers with the LayerManager so `onClickOutside` fires for the top-most layer only. Content rendered inside the portal counts as inside. `lockScroll` (opt-in, ref-counted) locks body scroll while mounted.",
      },
    },
  },
  render: function Render(args) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen((o) => !o)}>Toggle portal</Button>
        {open && (
          <Portal
            {...args}
            onClickOutside={(e) => {
              args.onClickOutside?.(e);
              setOpen(false);
            }}
          >
            <div
              style={{
                position: "fixed",
                top: 80,
                left: 80,
                padding: 16,
                background: "var(--color-surface)",
                boxShadow: "var(--shadow-md)",
              }}
            >
              Rendered in document.body
            </div>
          </Portal>
        )}
      </>
    );
  },
} satisfies Meta<typeof Portal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Toggle portal" }));
    const content = await screen.findByText("Rendered in document.body");
    // Rendered outside the story root.
    await expect(canvasElement.contains(content)).toBe(false);
    // Scroll lock is opt-in: a plain portal (dropdown/popover/toast) does not lock the page.
    await expect(document.body.style.overflow).not.toBe("hidden");
    // Mousedown on the portal's own content is NOT an outside click.
    await userEvent.click(content);
    await expect(args.onClickOutside).not.toHaveBeenCalled();
    await userEvent.pointer({ keys: "[MouseLeft]", target: document.body, coords: { x: 600, y: 400 } });
    await waitFor(() => expect(args.onClickOutside).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText("Rendered in document.body")).not.toBeInTheDocument());
  },
};

/** `lockScroll` is ref-counted: nested locking portals restore the original overflow only at the end. */
export const LockScrollNested: Story = {
  render: function Render() {
    const [outer, setOuter] = useState(false);
    const [inner, setInner] = useState(false);
    return (
      <>
        <Button onClick={() => setOuter((o) => !o)}>Toggle outer</Button>
        <Button onClick={() => setInner((o) => !o)}>Toggle inner</Button>
        {outer && (
          <Portal lockScroll>
            <span />
          </Portal>
        )}
        {inner && (
          <Portal lockScroll>
            <span />
          </Portal>
        )}
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const before = document.body.style.overflow;
    canvas.getByRole("button", { name: "Toggle outer" }).click();
    await waitFor(() => expect(document.body.style.overflow).toBe("hidden"));
    canvas.getByRole("button", { name: "Toggle inner" }).click();
    canvas.getByRole("button", { name: "Toggle outer" }).click();
    // Inner portal still mounted: still locked.
    await waitFor(() => expect(document.querySelectorAll("[data-portal]").length).toBe(1));
    await expect(document.body.style.overflow).toBe("hidden");
    canvas.getByRole("button", { name: "Toggle inner" }).click();
    await waitFor(() => expect(document.body.style.overflow).toBe(before));
  },
};
