import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import HoverCard from "./HoverCard";

const linkStyle = { color: "var(--color-accent-text)" };

const PersonCard = () => (
  <div style={{ display: "grid", gap: 8 }}>
    <div style={{ display: "flex", gap: 10, alignItems: "center", minWidth: 0 }}>
      <span
        aria-hidden="true"
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          width: 36,
          height: 36,
          borderRadius: "50%",
          overflow: "hidden",
          background: "var(--color-accent)",
          color: "var(--color-on-accent)",
          fontWeight: 600,
        }}
      >
        AL
      </span>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 600 }}>Ada Lovelace</div>
        <div style={{ color: "var(--color-text-secondary)", fontSize: "var(--font-size-sm)" }}>
          Analyst · London
        </div>
      </div>
    </div>
    <p style={{ margin: 0 }}>Writes about engines, numbers and the poetry of mathematics.</p>
    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
      <a href="#profile" style={linkStyle}>
        View profile
      </a>
      <button type="button">Follow</button>
    </div>
  </div>
);

const meta = {
  title: "Molecules/HoverCard",
  component: HoverCard,
  args: {
    trigger: (
      <a href="#ada" style={linkStyle}>
        Ada Lovelace
      </a>
    ),
    content: <PersonCard />,
    openDelay: 50,
    closeDelay: 100,
    placement: "bottomStart",
    onOpenChange: fn(),
  },
  argTypes: {
    trigger: { control: false },
    content: { control: false },
    open: { control: "boolean", description: "Controlled open state (leave unset for hover/focus)" },
  },
  render: (args) => (
    <div style={{ padding: "24px 24px 260px" }}>
      <p style={{ margin: 0 }}>
        Edited by <HoverCard {...args} /> two hours ago.{" "}
        <a href="#after" style={linkStyle}>
          Next link
        </a>
      </p>
    </div>
  ),
} satisfies Meta<typeof HoverCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Hover opens the card after `openDelay`; it stays open while the pointer is over it. */
export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const trigger = within(canvasElement).getByRole("link", { name: "Ada Lovelace" });
    await userEvent.hover(trigger);
    const card = await screen.findByRole("dialog", { name: "Ada Lovelace" });
    await expect(card).not.toHaveAttribute("role", "tooltip");
    await expect(trigger).toHaveAttribute("aria-details", card.id);
    await expect(args.onOpenChange).toHaveBeenCalledWith(true);

    // Moving from the trigger into the card keeps it open (grace period).
    await userEvent.unhover(trigger);
    await userEvent.hover(card);
    await new Promise((r) => setTimeout(r, 200));
    await expect(screen.getByRole("dialog", { name: "Ada Lovelace" })).toBeVisible();

    await userEvent.unhover(card);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await expect(trigger).not.toHaveAttribute("aria-details");
  },
};

/**
 * Keyboard focus opens the card at once. Tab moves into the card, Tab past its last item
 * continues after the trigger, Shift+Tab goes back, Escape closes.
 */
export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("link", { name: "Ada Lovelace" });
    await userEvent.tab();
    await expect(trigger).toHaveFocus();
    const card = await screen.findByRole("dialog", { name: "Ada Lovelace" });

    await userEvent.tab();
    await expect(within(card).getByRole("link", { name: "View profile" })).toHaveFocus();
    await userEvent.tab({ shift: true });
    await expect(trigger).toHaveFocus();
    await userEvent.tab();
    await userEvent.tab();
    await expect(within(card).getByRole("button", { name: "Follow" })).toHaveFocus();

    // Escape inside the card closes it and returns focus to the trigger.
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await expect(trigger).toHaveFocus();

    // Re-open by focusing again, then leave the card forward.
    await userEvent.tab({ shift: true });
    await userEvent.tab();
    await screen.findByRole("dialog");
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    await expect(canvas.getByRole("link", { name: "Next link" })).toHaveFocus();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  },
};

/** Escape on the trigger closes the card without moving focus. */
export const EscapeOnTrigger: Story = {
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("link", { name: "Ada Lovelace" });
    await userEvent.tab();
    await screen.findByRole("dialog");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await expect(trigger).toHaveFocus();
  },
};

/** On touch screens a tap toggles the card instead of following the link. */
export const Touch: Story = {
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("link", { name: "Ada Lovelace" });
    await userEvent.pointer({ keys: "[TouchA]", target: trigger });
    await screen.findByRole("dialog", { name: "Ada Lovelace" });
    await userEvent.pointer({ keys: "[TouchA]", target: trigger });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  },
};

/** Explicit name for the card, e.g. when the trigger is an avatar. */
export const CustomLabel: Story = {
  args: { "aria-label": "Profile preview", open: true },
  play: async () => {
    const card = await screen.findByRole("dialog", { name: "Profile preview" });
    await waitFor(() => expect(card).toBeVisible());
  },
};

export const LongContent: Story = {
  args: {
    open: true,
    width: 280,
    content: (
      <p style={{ margin: 0 }}>
        {"Averyveryverylongwordwithoutanyspacesthatmustbreakinsidethecard ".repeat(2)}
        {"Ordinary sentences wrap normally inside the card as well. ".repeat(4)}
      </p>
    ),
  },
  play: async () => {
    const card = await screen.findByRole("dialog");
    await expect(card.scrollWidth).toBeLessThanOrEqual(card.clientWidth + 1);
  },
};

export const DarkTheme: Story = {
  args: { open: true },
  globals: { theme: "dark" },
  play: async () => {
    const card = await screen.findByRole("dialog", { name: "Ada Lovelace" });
    await waitFor(() => expect(card).toBeVisible());
  },
};

export const RTL: Story = {
  args: {
    open: true,
    trigger: (
      <a href="#ada" style={linkStyle}>
        آدا لوفليس
      </a>
    ),
    content: <p style={{ margin: 0 }}>محللة بيانات في لندن.</p>,
  },
  globals: { direction: "rtl" },
  play: async ({ canvasElement }) => {
    const card = await screen.findByRole("dialog", { name: "آدا لوفليس" });
    const trigger = within(canvasElement).getByRole("link", { name: "آدا لوفليس" });
    // bottomStart mirrors: the card's right edge lines up with the trigger's right edge.
    await waitFor(() =>
      expect(
        Math.abs(card.getBoundingClientRect().right - trigger.getBoundingClientRect().right)
      ).toBeLessThan(2)
    );
  },
};
