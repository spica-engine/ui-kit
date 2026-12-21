import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import Breadcrumb, { TypeBreadcrumbItem } from "./Breadcrumb";

const onNavigate = fn();
const onClickProjects = fn();

const items: TypeBreadcrumbItem[] = [
  { label: "Home", href: "#home", icon: "home" },
  { label: "Projects", href: "#projects" },
  { label: "Website redesign", href: "#projects/website" },
  { label: "Settings" },
];

const deepItems: TypeBreadcrumbItem[] = [
  { label: "Home", href: "#home", icon: "home" },
  { label: "Workspace", href: "#workspace" },
  { label: "Projects", onClick: onClickProjects },
  { label: "Website redesign", href: "#projects/website" },
  { label: "Assets", href: "#projects/website/assets" },
  { label: "Images", href: "#projects/website/assets/images" },
  { label: "hero-banner.png" },
];

const meta = {
  title: "Molecules/Breadcrumb",
  component: Breadcrumb,
  args: { items, onNavigate },
  argTypes: {
    items: { control: false },
    separator: { control: false },
    renderLink: { control: false },
  },
  decorators: [
    (Story) => (
      <div style={{ minHeight: 260 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Breadcrumb>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole("navigation", { name: "Breadcrumb" });
    const list = within(nav).getByRole("list");
    await expect(within(list).getAllByRole("listitem")).toHaveLength(4);
    await expect(canvas.getByRole("link", { name: "Home" })).toHaveAttribute("href", "#home");
    await expect(canvas.getByRole("link", { name: "Projects" })).toBeVisible();
    // The current page is not a link.
    await expect(canvas.queryByRole("link", { name: "Settings" })).toBeNull();
    await expect(canvas.getByText("Settings").closest("[aria-current]")).toHaveAttribute(
      "aria-current",
      "page"
    );
    await userEvent.tab();
    await expect(canvas.getByRole("link", { name: "Home" })).toHaveFocus();
  },
};

/** `maxItems` collapses the middle into a "…" button that opens a menu of the hidden items. */
export const Collapsed: Story = {
  args: { items: deepItems, maxItems: 4 },
  play: async ({ canvasElement }) => {
    onNavigate.mockClear();
    onClickProjects.mockClear();
    const canvas = within(canvasElement);
    // 4 items plus the "…" entry.
    await expect(canvas.getAllByRole("listitem")).toHaveLength(5);
    await expect(canvas.queryByRole("link", { name: "Workspace" })).toBeNull();
    await expect(canvas.getByRole("link", { name: "Assets" })).toBeVisible();

    const more = canvas.getByRole("button", { name: "Show hidden path items" });
    await userEvent.click(more);
    const menu = await screen.findByRole("menu");
    const entries = within(menu).getAllByRole("menuitem");
    await expect(entries.map((e) => e.textContent)).toEqual([
      "Workspace",
      "Projects",
      "Website redesign",
    ]);
    await userEvent.click(within(menu).getByRole("menuitem", { name: "Website redesign" }));
    await expect(onNavigate).toHaveBeenCalledWith(
      expect.objectContaining({ href: "#projects/website" })
    );
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());

    // Keyboard: open with Enter, items with onClick are called.
    more.focus();
    await userEvent.keyboard("{Enter}");
    await screen.findByRole("menu");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect(onClickProjects).toHaveBeenCalled();
    await waitFor(() => expect(more).toHaveFocus());
  },
};

/** Long labels end in an ellipsis with the full text in `title`; nothing overflows. */
export const LongLabels: Story = {
  args: {
    items: [
      { label: "Home", href: "#home" },
      {
        label: "A category with a remarkably long and descriptive name",
        href: "#category",
      },
      { label: "An item whose title keeps going well past the available space" },
    ],
  },
  decorators: [
    (Story) => (
      <div data-testid="box" style={{ width: 320 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const box = canvas.getByTestId("box");
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth + 1);
    const link = canvas.getByRole("link", {
      name: "A category with a remarkably long and descriptive name",
    });
    await expect(link).toHaveAttribute(
      "title",
      "A category with a remarkably long and descriptive name"
    );
    const label = link.querySelector("span:last-child") as HTMLElement;
    await expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
  },
};

/** A custom separator. */
export const CustomSeparator: Story = {
  args: { separator: "/" },
};

/** Items with `onClick` and no `href` render as buttons. */
export const WithClickHandlers: Story = {
  args: { items: deepItems.slice(1, 4) },
  play: async ({ canvasElement }) => {
    onClickProjects.mockClear();
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Projects" }));
    await expect(onClickProjects).toHaveBeenCalled();
  },
};

/** `renderLink` lets an app use its router's Link. */
export const RouterLinks: Story = {
  args: {
    renderLink: ({ href, className, title, children }) => (
      <a
        href={href}
        className={className}
        title={title}
        data-router-link=""
        onClick={(e) => {
          e.preventDefault();
          onNavigate({ label: title, href });
        }}
      >
        {children}
      </a>
    ),
  },
  play: async ({ canvasElement }) => {
    onNavigate.mockClear();
    const link = within(canvasElement).getByRole("link", { name: "Projects" });
    await expect(link).toHaveAttribute("data-router-link");
    await userEvent.click(link);
    await expect(onNavigate).toHaveBeenCalledWith({ label: "Projects", href: "#projects" });
  },
};

export const DarkTheme: Story = {
  globals: { theme: "dark" },
  args: { items: deepItems, maxItems: 4 },
};

/** The order and the chevrons follow the reading direction. */
export const RTL: Story = {
  globals: { direction: "rtl" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(document.documentElement.dir).toBe("rtl"));
    const home = canvas.getByRole("link", { name: "Home" });
    const projects = canvas.getByRole("link", { name: "Projects" });
    await expect(home.getBoundingClientRect().left).toBeGreaterThan(
      projects.getBoundingClientRect().left
    );
    const chevron = canvasElement.querySelector("li:nth-child(2) [aria-hidden] svg") as Element;
    await expect(getComputedStyle(chevron).transform).not.toBe("none");
  },
};
