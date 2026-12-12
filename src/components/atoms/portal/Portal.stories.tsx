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
          "Renders children into `document.body`, locks body scroll while mounted and registers with the LayerManager so `onClickOutside` fires for the top-most layer only.",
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
    await expect(document.body.style.overflow).toBe("hidden");
    await userEvent.pointer({ keys: "[MouseLeft]", target: document.body, coords: { x: 600, y: 400 } });
    await waitFor(() => expect(args.onClickOutside).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText("Rendered in document.body")).not.toBeInTheDocument());
    await expect(document.body.style.overflow).not.toBe("hidden");
  },
};
