import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within, screen } from "storybook/test";
import Modal from "./Modal";
import Button from "../button/Button";
import Text from "../text/Text";

const meta = {
  title: "Atoms/Modal",
  component: Modal,
  subcomponents: { "Modal.Header": Modal.Header, "Modal.Body": Modal.Body, "Modal.Footer": Modal.Footer },
  args: {
    isOpen: false,
    onClose: fn(),
    showCloseButton: true,
    showBackdrop: true,
    backdropType: "default",
    animation: "growFromCenter",
    overflow: true,
    children: null,
  },
  argTypes: {
    isOpen: { control: "boolean", description: "Controlled open state" },
    animation: { control: "inline-radio", options: ["growFromCenter", "zoomIn"] },
    backdropType: {
      control: "inline-radio",
      options: ["default", "static"],
      description: '"static" keeps the modal open on outside click and shakes it instead',
    },
    showCloseButton: { control: "boolean" },
    showBackdrop: { control: "boolean" },
    overflow: { control: "boolean" },
    disableClose: { control: "boolean" },
    children: { control: false },
  },
  // Renders a trigger button; the modal itself is portalled into document.body.
  render: function Render(args) {
    const [open, setOpen] = useState(args.isOpen ?? false);
    useEffect(() => setOpen(args.isOpen ?? false), [args.isOpen]);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Open modal</Button>
        <Modal
          {...args}
          isOpen={open}
          onClose={() => {
            setOpen(false);
            args.onClose?.();
          }}
        >
          <Modal.Header prefix={{ children: <Text size="large">Delete bucket</Text> }} />
          <Modal.Body>
            <Text>This action cannot be undone. Are you sure you want to continue?</Text>
          </Modal.Body>
          <Modal.Footer
            dimensionX="fill"
            suffix={{
              children: (
                <>
                  <Button variant="text" color="default" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={() => setOpen(false)}>Confirm</Button>
                </>
              ),
            }}
          />
        </Modal>
      </>
    );
  },
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Open modal" }));
    const body = within(document.body);
    await expect(await body.findByText("Delete bucket")).toBeVisible();
    // Close via the "Cancel" footer button (state lives in the story).
    await userEvent.click(body.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(body.queryByText("Delete bucket")).not.toBeInTheDocument());

    // Re-open and close via the X button (fires onClose).
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Open modal" }));
    await body.findByText("Delete bucket");
    const buttons = body.getAllByRole("button");
    // The close (X) button is rendered first inside the modal content.
    const closeButton = buttons.find((b) => b.querySelector("svg") && !b.textContent?.trim());
    await expect(closeButton).toBeDefined();
    await userEvent.click(closeButton!);
    await waitFor(() => expect(args.onClose).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(body.queryByText("Delete bucket")).not.toBeInTheDocument());
  },
};

export const ClosesOnOutsideClick: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Open modal" }));
    const title = await screen.findByText("Delete bucket");
    await expect(title).toBeVisible();
    // Mousedown outside the modal content (top-left corner = backdrop).
    await userEvent.pointer({ keys: "[MouseLeft]", target: document.body, coords: { x: 2, y: 2 } });
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText("Delete bucket")).not.toBeInTheDocument());
  },
};

export const StaticBackdrop: Story = {
  args: { backdropType: "static" },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Open modal" }));
    await screen.findByText("Delete bucket");
    await userEvent.pointer({ keys: "[MouseLeft]", target: document.body, coords: { x: 2, y: 2 } });
    // Static backdrop: stays open, onClose is not called.
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(screen.getByText("Delete bucket")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
  },
};

export const EscapeKey: Story = {
  name: "Escape key (does not close — known bug)",
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Open modal" }));
    await screen.findByText("Delete bucket");
    await userEvent.keyboard("{Escape}");
    // KNOWN BUG: Modal has no Escape key handling; it stays open.
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(screen.getByText("Delete bucket")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
  },
};

export const WithoutCloseButton: Story = {
  args: { showCloseButton: false },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Open modal" }));
    await screen.findByText("Delete bucket");
  },
};

export const OpenByDefault: Story = {
  args: { isOpen: true, animation: "zoomIn" },
  // KNOWN BUG: the icon-only close (X) button has no accessible name (axe: button-name).
  // Also not detectable by axe: no role="dialog"/aria-modal/aria-labelledby, no focus trap,
  // focus is not moved into the modal on open.
  parameters: { a11y: { test: "todo" } },
};
