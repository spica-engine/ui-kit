import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import EmptyState from "./EmptyState";
import Button from "../../atoms/button/Button";

const onCreate = fn();

const meta = {
  title: "Molecules/EmptyState",
  component: EmptyState,
  args: {
    icon: "folder",
    title: "No items yet",
    description: "Items you create will show up here.",
    size: "md",
  },
  argTypes: {
    size: { control: "inline-radio", options: ["sm", "md"] },
    icon: { control: "text" },
    actions: { control: false },
    illustration: { control: false },
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "No items yet" })).toBeVisible();
    await expect(canvas.getByText("Items you create will show up here.")).toBeVisible();
  },
};

export const WithActions: Story = {
  args: {
    actions: (
      <>
        <Button onClick={onCreate}>Create item</Button>
        <Button variant="outlined" color="default">Import</Button>
      </>
    ),
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Create item" }));
    await expect(onCreate).toHaveBeenCalled();
  },
};

/** No results for a search: small size, inside a narrow panel. */
export const Small: Story = {
  args: {
    size: "sm",
    icon: "search",
    title: "No matches",
    description: "Try a different search term or clear the filters.",
  },
  decorators: [
    (Story) => (
      <div style={{ width: 260, border: "1px solid var(--color-border)", borderRadius: 8 }}>
        <Story />
      </div>
    ),
  ],
};

export const TitleOnly: Story = { args: { icon: undefined, description: undefined } };

/** Any artwork can replace the icon; it is decorative. */
export const WithIllustration: Story = {
  args: {
    illustration: (
      <svg width="120" height="72" viewBox="0 0 120 72" fill="none">
        <rect x="10" y="14" width="100" height="50" rx="8" fill="var(--color-surface-3)" />
        <rect x="22" y="26" width="48" height="6" rx="3" fill="var(--color-border-mid)" />
        <rect x="22" y="38" width="76" height="6" rx="3" fill="var(--color-border-mid)" />
        <rect x="22" y="50" width="32" height="6" rx="3" fill="var(--color-border-mid)" />
      </svg>
    ),
  },
};

/** Long words wrap instead of overflowing. */
export const LongContent: Story = {
  args: {
    title: "Nothing here for averyveryverylongidentifierwithoutanyspacesthatmustwrap",
    description:
      "This description is intentionally long so that it wraps across several lines while staying centered and readable in a narrow column.",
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
