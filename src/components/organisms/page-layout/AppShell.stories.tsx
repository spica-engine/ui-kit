import type { Meta, StoryObj } from "@storybook/react-vite";
import { ReactNode } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import AppShell from "./AppShell";
import PageHeader from "./PageHeader";
import Button from "../../atoms/button/Button";

const links = ["Overview", "Projects", "Reports", "Members", "Settings"];

const SidebarLinks = () => (
  <ul style={{ margin: 0, padding: 8, listStyle: "none", display: "grid", gap: 2 }}>
    {links.map((link, i) => (
      <li key={link}>
        <a
          href={`#${link.toLowerCase()}`}
          aria-current={i === 1 ? "page" : undefined}
          style={{
            display: "block",
            padding: "6px 10px",
            borderRadius: 6,
            color: "var(--color-text-primary)",
            textDecoration: "none",
            background: i === 1 ? "var(--color-accent-subtle-2)" : undefined,
          }}
        >
          {link}
        </a>
      </li>
    ))}
  </ul>
);

const Topbar = () => (
  <div
    style={{
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      justifyContent: "space-between",
      width: "100%",
      minWidth: 0,
      gap: 8,
    }}
  >
    <strong style={{ fontSize: 14, minWidth: 0 }}>Workspace</strong>
    <Button variant="outlined">Account</Button>
  </div>
);

const Content = () => (
  <div style={{ padding: 20, display: "grid", gap: 16 }}>
    <PageHeader
      title="Projects"
      description="Everything your team is working on."
      actions={<Button>New project</Button>}
      divider
    />
    <p style={{ margin: 0, color: "var(--color-text-secondary)" }}>Main content goes here.</p>
  </div>
);

const frame = (width: number | string) => (Story: () => ReactNode) => (
  <div style={{ width, maxWidth: "100%", height: 420, border: "1px solid var(--color-border)" }}>
    <Story />
  </div>
);

const meta = {
  title: "Organisms/AppShell",
  component: AppShell,
  args: {
    sidebar: <SidebarLinks />,
    topbar: <Topbar />,
    children: <Content />,
    sidebarLabel: "Primary",
    onSidebarOpenChange: fn(),
  },
  argTypes: {
    sidebar: { control: false },
    topbar: { control: false },
    children: { control: false },
    sidebarAs: { control: "inline-radio", options: ["nav", "aside", "div"] },
  },
  decorators: [frame(900)],
} satisfies Meta<typeof AppShell>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("banner")).toBeVisible();
    await expect(canvas.getByRole("navigation", { name: "Primary" })).toBeVisible();
    await expect(canvas.getByRole("main")).toHaveTextContent("Main content goes here.");
    // Not collapsible and wide: no toggle.
    await expect(canvas.queryByRole("button", { name: "Toggle sidebar" })).toBeNull();
  },
};

/** A toggle in the top bar collapses the sidebar. */
export const Collapsible: Story = {
  args: { collapsible: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole("button", { name: "Toggle sidebar" });
    const sidebar = canvas.getByRole("navigation", { name: "Primary" });
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(toggle).toHaveAttribute("aria-controls", sidebar.id);

    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(sidebar).not.toBeVisible();
    await expect(args.onSidebarOpenChange).toHaveBeenLastCalledWith(false);

    await userEvent.keyboard("{Enter}");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(sidebar).toBeVisible();
  },
};

export const StartsCollapsed: Story = {
  args: { collapsible: true, defaultSidebarOpen: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Toggle sidebar" })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
  },
};

/** Below `overlayBreakpoint` the sidebar is a drawer over the content. */
export const NarrowDrawer: Story = {
  decorators: [frame(480)],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = await canvas.findByRole("button", { name: "Toggle sidebar" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    const sidebar = canvasElement.querySelector(`#${CSS.escape(toggle.getAttribute("aria-controls")!)}`) as HTMLElement;
    await expect(sidebar).not.toBeVisible();

    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(sidebar).toBeVisible();
    await waitFor(() => expect(sidebar).toHaveFocus());
    await expect(getComputedStyle(sidebar).position).toBe("absolute");

    // Escape closes the drawer and returns focus to the toggle.
    await userEvent.keyboard("{Escape}");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toHaveFocus();

    // Clicking the backdrop closes it too.
    await userEvent.click(toggle);
    const backdrop = canvasElement.querySelector('[class*="backdrop"]') as HTMLElement;
    await userEvent.click(backdrop, { pointerEventsCheck: 0 });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  },
};

/** Without a top bar the shell still renders a header for the toggle when it is needed. */
export const SidebarOnly: Story = {
  args: { topbar: undefined, sidebarAs: "aside", sidebarLabel: "Filters" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("banner")).toBeNull();
    await expect(canvas.getByRole("complementary", { name: "Filters" })).toBeVisible();
  },
};

/** Dark theme (axe checks contrast here too). */
export const DarkTheme: Story = { args: { collapsible: true }, globals: { theme: "dark" } };
