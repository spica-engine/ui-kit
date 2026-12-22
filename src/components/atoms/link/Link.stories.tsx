import type { Meta, StoryObj } from "@storybook/react-vite";
import { AnchorHTMLAttributes } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import Link from "./Link";

const onNavigate = fn();

/** Stand-in for a router's Link component: navigates on click without a page load. */
const FakeRouterLink = ({ to, ...props }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) => (
  <a
    {...props}
    href={to}
    data-router-link=""
    onClick={(e) => {
      e.preventDefault();
      onNavigate(to);
    }}
  />
);

const meta = {
  title: "Atoms/Link",
  component: Link,
  args: {
    children: "View documentation",
    href: "#documentation",
    variant: "default",
    external: false,
    showVisited: false,
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["default", "subtle", "inline"] },
    render: { control: false },
    as: { control: false },
  },
} satisfies Meta<typeof Link>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const link = canvas.getByRole("link", { name: "View documentation" });
    await expect(link).toHaveAttribute("href", "#documentation");
    await expect(link).not.toHaveAttribute("target");
    await userEvent.tab();
    await expect(link).toHaveFocus();
  },
};

export const Variants: Story = {
  render: (args) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <Link {...args} variant="default">
        Default link
      </Link>
      <Link {...args} variant="subtle">
        Subtle link
      </Link>
      <p style={{ margin: 0, color: "var(--color-text-primary)", fontSize: 13 }}>
        Inline links sit in running text, like{" "}
        <Link {...args} variant="inline">
          this one
        </Link>
        , and are always underlined.
      </p>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("link")).toHaveLength(3);
    const inline = canvas.getByRole("link", { name: "this one" });
    await expect(getComputedStyle(inline).textDecorationLine).toBe("underline");
  },
};

/** External links open in a new tab and say so to screen readers. */
export const External: Story = {
  args: { external: true, href: "https://example.com", children: "Example website" },
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole("link", {
      name: "Example website (opens in a new tab)",
    });
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  },
};

/** `render` hands the computed props to a router link. */
export const RouterLink: Story = {
  args: { children: "Go to settings", href: undefined },
  render: (args) => (
    <Link {...args} render={(props) => <FakeRouterLink to="/settings" {...props} />} />
  ),
  play: async ({ canvasElement }) => {
    onNavigate.mockClear();
    const link = within(canvasElement).getByRole("link", { name: "Go to settings" });
    await expect(link).toHaveAttribute("data-router-link");
    await userEvent.click(link);
    await expect(onNavigate).toHaveBeenCalledWith("/settings");
  },
};

/** `as` swaps the element while keeping the styling; extra props reach the component. */
export const AsComponent: Story = {
  args: { children: "Open profile", href: undefined },
  render: (args) => <Link {...args} as={FakeRouterLink} to="/profile" />,
  play: async ({ canvasElement }) => {
    onNavigate.mockClear();
    const link = within(canvasElement).getByRole("link", { name: "Open profile" });
    await expect(link).toHaveAttribute("href", "/profile");
    await userEvent.click(link);
    await expect(onNavigate).toHaveBeenCalledWith("/profile");
  },
};

/** Long unbroken text wraps instead of overflowing its container. */
export const LongText: Story = {
  args: {
    external: true,
    href: "https://example.com",
    children: "https://example.com/a/very/long/address/that/would/otherwise/overflow/the/container",
  },
  decorators: [
    (Story) => (
      <div data-testid="box" style={{ width: 200 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const box = within(canvasElement).getByTestId("box");
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth + 1);
  },
};

export const DarkTheme: Story = {
  globals: { theme: "dark" },
  render: Variants.render,
};

export const RTL: Story = {
  globals: { direction: "rtl" },
  args: { external: true, href: "https://example.com", children: "Example website" },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("link", { name: "Example website (opens in a new tab)" })
    ).toBeVisible();
  },
};
