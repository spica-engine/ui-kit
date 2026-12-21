import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within, screen } from "storybook/test";
import Modal from "./Modal";
import Button from "../button/Button";
import Text from "../text/Text";
import Select, { type TypeValue } from "../../molecules/select/Select";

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
    // Dialog semantics: named by its header.
    const dialog = body.getByRole("dialog", { name: "Delete bucket" });
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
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
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Open modal" }));
    await screen.findByText("Delete bucket");
    await userEvent.keyboard("{Escape}");
    await expect(args.onClose).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByText("Delete bucket")).not.toBeInTheDocument());
  },
};

/** Focus moves into the dialog, Tab is trapped inside, and focus returns to the trigger on close. */
export const FocusManagement: Story = {
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("button", { name: "Open modal" });
    await userEvent.click(trigger);
    const dialog = await screen.findByRole("dialog");
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    // Tab cycles through Close, Cancel, Confirm and wraps around, never leaving the dialog.
    for (let i = 0; i < 5; i++) {
      await userEvent.tab();
      await expect(dialog.contains(document.activeElement)).toBe(true);
    }
    await userEvent.tab({ shift: true });
    await expect(dialog.contains(document.activeElement)).toBe(true);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

/** Body scroll is locked while open and restored on close. */
export const ScrollLock: Story = {
  play: async ({ canvasElement }) => {
    const before = document.body.style.overflow;
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Open modal" }));
    await screen.findByRole("dialog");
    await expect(document.body.style.overflow).toBe("hidden");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await expect(document.body.style.overflow).toBe(before);
  },
};

/** `disableClose`: Escape, outside click and the close button can't dismiss the modal. */
export const DisableClose: Story = {
  args: { disableClose: true },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Open modal" }));
    await screen.findByRole("dialog");
    await expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    await userEvent.keyboard("{Escape}");
    await userEvent.pointer({ keys: "[MouseLeft]", target: document.body, coords: { x: 2, y: 2 } });
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(screen.getByRole("dialog")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
  },
};

/**
 * Controlled usage where the parent keeps `isOpen` true and toggles it later: closing
 * through onClose must not leave the modal stuck closed when the parent re-opens it.
 */
export const ControlledReopen: Story = {
  render: function Render(args) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Open modal</Button>
        <Modal
          {...args}
          isOpen={open}
          onClose={() => {
            args.onClose?.();
            setOpen(false);
          }}
        >
          <Modal.Header prefix={{ children: <Text size="large">Controlled</Text> }} />
          <Modal.Body>
            <Text>Body</Text>
          </Modal.Body>
        </Modal>
      </>
    );
  },
  play: async ({ canvasElement, args }) => {
    const trigger = within(canvasElement).getByRole("button", { name: "Open modal" });
    for (let i = 1; i <= 2; i++) {
      await userEvent.click(trigger);
      const dialog = await screen.findByRole("dialog", { name: "Controlled" });
      await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
      await expect(args.onClose).toHaveBeenCalledTimes(i);
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    }
  },
};

/**
 * A Select inside a modal: picking an option or pressing Escape in the dropdown only affects
 * the dropdown (top-most layer), not the modal.
 */
export const NestedLayers: Story = {
  render: function Render(args) {
    const [open, setOpen] = useState(false);
    const [value, setValue] = useState<TypeValue>("");
    return (
      <>
        <Button onClick={() => setOpen(true)}>Open modal</Button>
        <Modal {...args} isOpen={open} onClose={() => { args.onClose?.(); setOpen(false); }}>
          <Modal.Header prefix={{ children: <Text size="large">Pick a fruit</Text> }} />
          <Modal.Body>
            <Select options={["Apple", "Banana"]} value={value} onChange={setValue} placeholder="Fruit" />
          </Modal.Body>
        </Modal>
      </>
    );
  },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Open modal" }));
    const dialog = await screen.findByRole("dialog", { name: "Pick a fruit" });
    const combobox = within(dialog).getByRole("combobox", { name: "Fruit" });
    await userEvent.click(combobox);
    await screen.findByRole("listbox");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    await expect(args.onClose).not.toHaveBeenCalled();
    await userEvent.click(combobox);
    await userEvent.click(await screen.findByRole("option", { name: "Banana" }));
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(dialog).toBeInTheDocument();
    await expect(combobox).toHaveTextContent("Banana");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(args.onClose).toHaveBeenCalledTimes(1));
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
};
