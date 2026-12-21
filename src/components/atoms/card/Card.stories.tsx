import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import Card from "./Card";
import Button from "../button/Button";

const meta = {
  title: "Atoms/Card",
  component: Card,
  args: {
    title: "Monthly report",
    description: "Summary of activity over the last 30 days.",
    padding: "md",
    children: "Card content goes here. Any layout can be placed inside the body.",
  },
  argTypes: {
    padding: { control: "inline-radio", options: ["none", "sm", "md"] },
    as: { control: "select", options: ["div", "section", "article", "li", "aside"] },
    header: { control: false },
    footer: { control: false },
    actions: { control: false },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Monthly report" })).toBeVisible();
    // Not clickable: no button or link.
    await expect(canvas.queryByRole("button")).toBeNull();
    await expect(canvas.queryByRole("link")).toBeNull();
  },
};

export const WithActionsAndFooter: Story = {
  args: {
    actions: (
      <Button variant="text" color="default">
        Edit
      </Button>
    ),
    footer: (
      <>
        <Button>Save</Button>
        <Button variant="outlined" color="default">
          Cancel
        </Button>
      </>
    ),
  },
};

export const BodyOnly: Story = {
  args: { title: undefined, description: undefined, padding: "sm" },
};

export const NoPadding: Story = {
  args: {
    title: undefined,
    description: undefined,
    padding: "none",
    children: (
      <div
        style={{ height: 120, background: "var(--color-surface-3)", borderRadius: "9px 9px 0 0" }}
        aria-hidden="true"
      />
    ),
    footer: <span>Caption under the media</span>,
  },
};

/** Hover style only; nothing to activate. */
export const Interactive: Story = { args: { interactive: true } };

/** `onClick` renders a real button stretched over the card, named by the title. */
export const Clickable: Story = {
  args: {
    onClick: fn(),
    actions: (
      <Button variant="text" color="default" onClick={fn()}>
        Share
      </Button>
    ),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "Monthly report" });
    // Keyboard: the card's button is the first tab stop and activates with Enter.
    button.focus();
    await expect(button).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(args.onClick).toHaveBeenCalledTimes(1);
    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: "Share" })).toHaveFocus();
    // Hit-test like a real pointer: the body is covered by the card's button...
    const hitAt = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) as HTMLElement;
    };
    const bodyHit = hitAt(canvas.getByText(/Card content goes here/));
    await expect(bodyHit).toBe(button);
    await userEvent.click(bodyHit);
    await expect(args.onClick).toHaveBeenCalledTimes(2);
    // ...while header actions sit above it and stay separately clickable.
    const share = canvas.getByRole("button", { name: "Share" });
    await expect(share.contains(hitAt(share))).toBe(true);
    await userEvent.click(share);
    await expect(args.onClick).toHaveBeenCalledTimes(2);
  },
};

/** `href` renders a link instead. */
export const AsLink: Story = {
  args: { href: "#details", as: "article" },
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole("link", { name: "Monthly report" });
    await expect(link).toHaveAttribute("href", "#details");
    await expect(within(canvasElement).getByRole("article")).toBeVisible();
  },
};

/** Without a title, `actionLabel` names the card's button. */
export const ClickableWithoutTitle: Story = {
  args: {
    title: undefined,
    description: undefined,
    actionLabel: "Open details",
    onClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Open details" })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Open details" }));
    await expect(args.onClick).toHaveBeenCalled();
  },
};

/** A list of cards using `as="li"`. */
export const List: Story = {
  render: (args) => (
    <ul style={{ display: "grid", gap: 8, padding: 0, margin: 0 }}>
      {["First", "Second", "Third"].map((name) => (
        <Card key={name} {...args} as="li" title={name} description={undefined} children={undefined} padding="sm" href={`#${name}`} />
      ))}
    </ul>
  ),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getAllByRole("listitem")).toHaveLength(3);
  },
};

/** Long words in the title and body wrap within the card. */
export const LongContent: Story = {
  args: {
    title: "Averyveryverylongtitlewithoutanyspacesthatwouldnormallyoverflowthecard",
    description: "https://example.com/some/really/long/path/that/keeps/going/and/going",
    children: "Body text with averyveryverylongwordthatmustbreakinsteadofoverflowingthecontainer.",
    actions: (
      <Button variant="text" color="default">
        Edit
      </Button>
    ),
  },
  decorators: [
    (Story) => (
      <div data-testid="frame" style={{ width: 240 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const frame = within(canvasElement).getByTestId("frame");
    await expect(frame.scrollWidth).toBeLessThanOrEqual(frame.clientWidth);
  },
};
