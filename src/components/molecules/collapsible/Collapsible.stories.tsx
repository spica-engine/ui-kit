import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import Collapsible from "./Collapsible";

const meta = {
  title: "Molecules/Collapsible",
  component: Collapsible,
  args: {
    label: "Advanced options",
    onOpenChange: fn(),
    children: (
      <p style={{ margin: 0 }}>
        These settings are rarely needed. Change them only if you know what they do.{" "}
        <a href="#details" style={{ color: "var(--color-accent-text)" }}>
          Read more
        </a>
      </p>
    ),
  },
  argTypes: {
    open: { control: "boolean", description: "Controlled open state (leave unset for uncontrolled)" },
    trigger: { control: false },
    children: { control: false },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 480 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Collapsible>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Click or press Enter/Space on the trigger to show and hide the region. */
export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "Advanced options" });
    await expect(button).toHaveAttribute("aria-expanded", "false");
    const region = canvasElement.querySelector(`#${CSS.escape(button.getAttribute("aria-controls")!)}`)!;
    await expect(region).toBeInTheDocument();
    // Closed content is hidden from assistive technology and from focus.
    await waitFor(() => expect(canvas.queryByRole("link", { name: "Read more" })).not.toBeInTheDocument());

    await userEvent.click(button);
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(args.onOpenChange).toHaveBeenCalledWith(true);
    await waitFor(() => expect(canvas.getByRole("link", { name: "Read more" })).toBeVisible());

    // Keyboard.
    button.focus();
    await userEvent.keyboard("{Enter}");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await userEvent.keyboard(" ");
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await userEvent.tab();
    await expect(canvas.getByRole("link", { name: "Read more" })).toHaveFocus();
  },
};

export const DefaultOpen: Story = {
  args: { defaultOpen: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Advanced options" })).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByRole("link", { name: "Read more" })).toBeVisible();
  },
};

/** With `unmountWhenClosed` the content leaves the DOM once the region has closed. */
export const UnmountWhenClosed: Story = {
  args: { unmountWhenClosed: true, defaultOpen: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvasElement.querySelector("a")).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Advanced options" }));
    await waitFor(() => expect(canvasElement.querySelector("a")).not.toBeInTheDocument());
    await userEvent.click(canvas.getByRole("button", { name: "Advanced options" }));
    await expect(canvasElement.querySelector("a")).toBeInTheDocument();
  },
};

/** Controlled by the parent: the trigger only requests a change. */
export const Controlled: Story = {
  render: (args) => {
    const [open, setOpen] = useState(false);
    return (
      <div>
        <p style={{ margin: "0 0 8px", overflowWrap: "anywhere" }}>State: {open ? "open" : "closed"}</p>
        <Collapsible
          {...args}
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            args.onOpenChange?.(next);
          }}
        />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Advanced options" }));
    await expect(canvas.getByText("State: open")).toBeInTheDocument();
  },
};

/** A custom trigger element gets the disclosure attributes injected. */
export const CustomTrigger: Story = {
  args: {
    label: undefined,
    trigger: (
      <button type="button" style={{ padding: "6px 10px" }}>
        Show details
      </button>
    ),
    children: <p style={{ margin: 0 }}>Extra details shown under a custom button.</p>,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "Show details" });
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(button).toHaveAttribute("aria-controls");
    await userEvent.click(button);
    await expect(button).toHaveAttribute("aria-expanded", "true");
  },
};

/** Render-function trigger, e.g. to change the text with the state. */
export const RenderTrigger: Story = {
  args: {
    label: undefined,
    trigger: ({ open, ...props }) => <button {...props}>{open ? "Show less" : "Show more"}</button>,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Show more" }));
    await expect(canvas.getByRole("button", { name: "Show less" })).toHaveAttribute("aria-expanded", "true");
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button", { name: "Advanced options" })).toBeDisabled();
  },
};

/** Long labels and unbroken words wrap instead of overflowing. */
export const LongContent: Story = {
  args: {
    defaultOpen: true,
    label:
      "A rather long trigger label that needs to wrap onto a second line when the container is narrow enough",
    children: (
      <p style={{ margin: 0 }}>
        {"Averyveryverylongwordwithoutanyspacesthatmustbreaksomewhereratherthanoverflow ".repeat(3)}
        {"Normal text follows. ".repeat(20)}
      </p>
    ),
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 260 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const root = canvasElement.firstElementChild as HTMLElement;
    await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth + 1);
  },
};

export const DarkTheme: Story = {
  args: { defaultOpen: true },
  globals: { theme: "dark" },
};

export const RTL: Story = {
  args: { label: "خيارات متقدمة", defaultOpen: false },
  globals: { direction: "rtl" },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole("button", { name: "خيارات متقدمة" });
    await userEvent.click(button);
    await expect(button).toHaveAttribute("aria-expanded", "true");
  },
};
