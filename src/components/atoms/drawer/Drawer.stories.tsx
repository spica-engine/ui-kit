import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within, screen } from "storybook/test";
import Drawer, { drawerSizes } from "./Drawer";
import Button from "../button/Button";
import Text from "../text/Text";

const meta = {
  title: "Atoms/Drawer",
  component: Drawer,
  args: {
    placement: "right",
    size: "md",
    isOpen: false,
    showBackdrop: true,
    backdropType: "default",
    showCloseButton: true,
    onClose: fn(),
  },
  argTypes: {
    placement: { control: "inline-radio", options: ["top", "right", "bottom", "left"] },
    size: {
      control: "select",
      options: [...drawerSizes, 300, "40vw"],
      description: `One of ${drawerSizes.join(", ")} or a custom number (px) / CSS length`,
    },
    isOpen: { control: "boolean" },
    showBackdrop: { control: "boolean" },
    backdropType: { control: "inline-radio", options: ["default", "static"] },
    showCloseButton: { control: "boolean" },
    children: { control: false },
  },
  render: function Render(args) {
    const [open, setOpen] = useState(args.isOpen ?? false);
    useEffect(() => setOpen(args.isOpen ?? false), [args.isOpen]);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Open drawer</Button>
        <Drawer
          {...args}
          isOpen={open}
          onClose={() => {
            setOpen(false);
            args.onClose?.();
          }}
        >
          <div style={{ padding: 24 }}>
            <Text size="large">Drawer title</Text>
            <p>
              <Text>Drawer content goes here.</Text>
            </p>
          </div>
        </Drawer>
      </>
    );
  },
} satisfies Meta<typeof Drawer>;

export default meta;
type Story = StoryObj<typeof meta>;

const openDrawer = async (canvasElement: HTMLElement) => {
  await userEvent.click(within(canvasElement).getByRole("button", { name: "Open drawer" }));
  return screen.findByText("Drawer title");
};

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await expect(await openDrawer(canvasElement)).toBeInTheDocument();
    const dialog = screen.getByRole("dialog");
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    // Focus is moved into the (modal) drawer.
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    await expect(args.onClose).toHaveBeenCalledTimes(1);
    // Unmounted after the 220ms transition.
    await waitFor(() => expect(screen.queryByText("Drawer title")).not.toBeInTheDocument());
  },
};

export const ClosesOnBackdropClick: Story = {
  play: async ({ canvasElement, args }) => {
    await openDrawer(canvasElement);
    // Right drawer: the left edge of the viewport is backdrop.
    const backdrop = document.elementFromPoint(5, window.innerHeight / 2) as HTMLElement;
    await userEvent.click(backdrop);
    await expect(args.onClose).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByText("Drawer title")).not.toBeInTheDocument());
  },
};

export const StaticBackdrop: Story = {
  args: { backdropType: "static" },
  play: async ({ canvasElement, args }) => {
    await openDrawer(canvasElement);
    const backdrop = document.elementFromPoint(5, window.innerHeight / 2) as HTMLElement;
    await userEvent.click(backdrop);
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(screen.getByText("Drawer title")).toBeInTheDocument();
  },
};

export const EscapeKey: Story = {
  play: async ({ canvasElement, args }) => {
    const trigger = within(canvasElement).getByRole("button", { name: "Open drawer" });
    await openDrawer(canvasElement);
    await userEvent.keyboard("{Escape}");
    await expect(args.onClose).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByText("Drawer title")).not.toBeInTheDocument());
    // Focus returns to the element that opened the drawer.
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

/** HTML props (className, aria-*, data-*) are forwarded to the drawer panel. */
export const ForwardsProps: Story = {
  args: { isOpen: true, className: "custom-drawer", "aria-label": "Settings", "data-testid": "drawer-panel" } as never,
  play: async () => {
    const panel = await screen.findByTestId("drawer-panel");
    await expect(panel).toHaveClass("custom-drawer");
    await expect(screen.getByRole("dialog", { name: "Settings" })).toBe(panel);
  },
};

export const Left: Story = { args: { placement: "left", isOpen: true } };
export const Top: Story = { args: { placement: "top", size: "sm", isOpen: true } };
export const Bottom: Story = { args: { placement: "bottom", size: "sm", isOpen: true } };
export const CustomSize: Story = { args: { size: 300, isOpen: true } };
export const WithoutBackdrop: Story = { args: { showBackdrop: false, isOpen: true } };
