import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import NavigationMenu, { TypeNavigationItem } from "./NavigationMenu";

const items: TypeNavigationItem[] = [
  { label: "Overview", href: "#overview", current: true },
  {
    label: "Features",
    groups: [
      {
        title: "Create",
        links: [
          {
            label: "Editor",
            href: "#editor",
            icon: "pencil",
            description: "Write and format documents.",
          },
          {
            label: "Templates",
            href: "#templates",
            icon: "fileMultiple",
            description: "Start from a ready-made layout.",
          },
        ],
      },
      {
        title: "Collaborate",
        links: [
          {
            label: "Sharing",
            href: "#sharing",
            icon: "users",
            description: "Invite people and set permissions.",
          },
          {
            label: "Comments",
            href: "#comments",
            icon: "notes",
            description: "Discuss changes in context.",
          },
        ],
      },
      {
        title: "Organise",
        links: [
          { label: "Folders", href: "#folders", icon: "folder" },
          { label: "Search", href: "#search", icon: "search" },
        ],
      },
    ],
    footer: "New: offline mode is available on every plan.",
  },
  {
    label: "Resources",
    links: [
      { label: "Documentation", href: "#docs", description: "Guides and references." },
      { label: "Blog", href: "#blog", description: "News and stories from the team." },
      { label: "Community", href: "#community", description: "Ask questions and share ideas." },
    ],
  },
  { label: "Pricing", href: "#pricing" },
];

const Logo = () => (
  <span
    style={{ fontWeight: 600, fontSize: "var(--font-size-lg)", color: "var(--color-text-primary)" }}
  >
    Acme
  </span>
);

const meta = {
  title: "Organisms/NavigationMenu",
  component: NavigationMenu,
  args: {
    items,
    "aria-label": "Main",
    start: <Logo />,
    collapseBelow: 560,
  },
  argTypes: {
    items: { control: false },
    start: { control: false },
    end: { control: false },
  },
  decorators: [
    (Story) => (
      <div style={{ minHeight: 380, maxWidth: 900 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof NavigationMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole("navigation", { name: "Main" });
    await expect(within(nav).getByRole("link", { name: "Overview" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    // Disclosure buttons, not a role=menu.
    await expect(canvas.queryByRole("menu")).toBeNull();
    const features = canvas.getByRole("button", { name: "Features" });
    const resources = canvas.getByRole("button", { name: "Resources" });
    await expect(features).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(features);
    await expect(features).toHaveAttribute("aria-expanded", "true");
    const panel = canvasElement.querySelector<HTMLElement>(
      `#${CSS.escape(features.getAttribute("aria-controls")!)}`
    )!;
    await expect(panel).toBeVisible();
    await expect(within(panel).getByRole("list", { name: "Collaborate" })).toBeVisible();
    await expect(within(panel).getByRole("link", { name: /Sharing/ })).toHaveAccessibleName(
      "Sharing Invite people and set permissions."
    );

    // Only one panel at a time.
    await userEvent.click(resources);
    await expect(resources).toHaveAttribute("aria-expanded", "true");
    await expect(features).toHaveAttribute("aria-expanded", "false");

    // Escape closes and returns focus to the button.
    await userEvent.keyboard("{Escape}");
    await expect(resources).toHaveAttribute("aria-expanded", "false");
    await expect(resources).toHaveFocus();

    // A click outside closes.
    await userEvent.click(features);
    await userEvent.click(canvasElement.ownerDocument.body);
    await waitFor(() => expect(features).toHaveAttribute("aria-expanded", "false"));
  },
};

/** Tab reaches the panel links right after their button; leaving the navigation closes it. */
export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.tab();
    await expect(canvas.getByRole("link", { name: "Overview" })).toHaveFocus();
    await userEvent.tab();
    const features = canvas.getByRole("button", { name: "Features" });
    await expect(features).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(features).toHaveAttribute("aria-expanded", "true");
    await userEvent.tab();
    await expect(canvas.getByRole("link", { name: /Editor/ })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await expect(features).toHaveFocus();
    await expect(features).toHaveAttribute("aria-expanded", "false");
    // Space toggles too.
    await userEvent.keyboard(" ");
    await expect(features).toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard(" ");
    await expect(features).toHaveAttribute("aria-expanded", "false");
  },
};

/** Pointer users get the panel on hover, after a short delay. */
export const Hover: Story = {
  play: async ({ canvasElement }) => {
    const resources = within(canvasElement).getByRole("button", { name: "Resources" });
    await userEvent.hover(resources);
    await waitFor(() => expect(resources).toHaveAttribute("aria-expanded", "true"));
    // A click right after hover-open keeps the panel open.
    await userEvent.click(resources);
    await expect(resources).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(resources);
    await expect(resources).toHaveAttribute("aria-expanded", "false");
  },
};

/** The section holding the current page is marked. */
export const CurrentInPanel: Story = {
  args: {
    items: items.map((item) =>
      "links" in item && item.links
        ? { ...item, links: item.links.map((l) => ({ ...l, current: l.label === "Blog" })) }
        : "href" in item
          ? { ...item, current: false }
          : item
    ),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Resources" }));
    await expect(canvas.getByRole("link", { name: /Blog/ })).toHaveAttribute(
      "aria-current",
      "page"
    );
  },
};

export const WithEndContent: Story = {
  args: {
    end: (
      <a
        href="#sign-in"
        style={{ color: "var(--color-accent-text)", fontSize: "var(--font-size-md)" }}
      >
        Sign in
      </a>
    ),
  },
};

/** Below `collapseBelow` the items fold into a single "Menu" disclosure. */
export const NarrowContainer: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 340 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const menu = canvas.getByRole("button", { name: "Menu" });
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(canvas.queryByRole("button", { name: "Features" })).toBeNull();
    await userEvent.click(menu);
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByRole("link", { name: "Overview" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    const features = canvas.getByRole("button", { name: "Features" });
    await userEvent.click(features);
    await expect(features).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByRole("link", { name: /Templates/ })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toHaveFocus();
  },
};

export const LongContent: Story = {
  args: {
    items: [
      { label: "A navigation item with a rather long label", href: "#a" },
      {
        label: "Another section whose name keeps going",
        links: [
          {
            label: "A link whose label is far longer than anyone would reasonably expect it to be",
            href: "#b",
            description:
              "And a description that goes on and on, explaining at great length what can be found behind this link, so that it must wrap.",
          },
        ],
      },
      { label: "Short", href: "#c" },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Another section whose name keeps going" })
    );
    const nav = canvas.getByRole("navigation");
    await expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth + 1);
  },
};

export const DarkTheme: Story = {
  globals: { theme: "dark" },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Features" }));
  },
};

/** Right to left: panels open under their button and stay inside the navigation. */
export const RTL: Story = {
  globals: { direction: "rtl" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const resources = canvas.getByRole("button", { name: "Resources" });
    await userEvent.click(resources);
    const panel = canvasElement.querySelector<HTMLElement>(
      `#${CSS.escape(resources.getAttribute("aria-controls")!)}`
    )!;
    const nav = canvas.getByRole("navigation").getBoundingClientRect();
    await waitFor(() => {
      const box = panel.getBoundingClientRect();
      expect(box.left).toBeGreaterThanOrEqual(nav.left - 1);
      expect(box.right).toBeLessThanOrEqual(nav.right + 1);
      // Aligned with the button's start edge (its right side).
      expect(Math.abs(box.right - resources.getBoundingClientRect().right)).toBeLessThan(2);
    });
  },
};
