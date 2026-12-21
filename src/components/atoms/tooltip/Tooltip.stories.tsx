import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within, screen } from "storybook/test";
import Tooltip from "./Tooltip";
import Button from "../button/Button";
import Icon from "../icon/Icon";

const placements = [
  "top",
  "topStart",
  "topEnd",
  "bottom",
  "bottomStart",
  "bottomEnd",
  "left",
  "leftStart",
  "leftEnd",
  "right",
  "rightStart",
  "rightEnd",
];

const meta = {
  title: "Atoms/Tooltip",
  component: Tooltip,
  args: {
    content: "Delete project",
    placement: "top",
    openDelay: 400,
    children: (
      <Button variant="icon" aria-label="Delete">
        <Icon name="delete" />
      </Button>
    ),
    onOpenChange: fn(),
  },
  argTypes: {
    placement: { control: "select", options: placements },
    open: { control: "boolean", description: "Controlled open state (leave unset for hover/focus)" },
    children: { control: false },
  },
  decorators: [
    (Story) => (
      <div style={{ padding: 80, display: "flex", justifyContent: "center" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Hover shows it after a short delay; moving away hides it. */
export const Default: Story = {
  args: { openDelay: 50 },
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole("button", { name: "Delete" });
    await userEvent.hover(button);
    const tip = await screen.findByRole("tooltip");
    await expect(tip).toHaveTextContent("Delete project");
    await expect(button).toHaveAttribute("aria-describedby", tip.id);
    await userEvent.unhover(button);
    await waitFor(() => expect(screen.queryByRole("tooltip")).not.toBeInTheDocument());
    await expect(args.onOpenChange).toHaveBeenCalledWith(false);
  },
};

/** Keyboard focus shows it at once; Escape hides it without moving focus. */
export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole("button", { name: "Delete" });
    await userEvent.tab();
    await expect(button).toHaveFocus();
    const tip = await screen.findByRole("tooltip");
    await waitFor(() => expect(tip).toBeVisible());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("tooltip")).not.toBeInTheDocument());
    await expect(button).toHaveFocus();
  },
};

export const Placements: Story = {
  args: { open: true },
  render: (args) => (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, auto)", gap: 72 }}>
      {(["top", "right", "bottom", "left"] as const).map((p) => (
        <Tooltip key={p} {...args} placement={p} content={p}>
          <Button>{p}</Button>
        </Tooltip>
      ))}
    </div>
  ),
};

/** Long text wraps at `maxWidth`. */
export const LongContent: Story = {
  args: {
    open: true,
    content:
      "Deleting a project removes all of its data. This cannot be undone.",
    children: <Button>Hover me</Button>,
  },
};

/** With `truncatedOnly`, only the label that is actually cut off gets a tooltip. */
export const TruncatedOnly: Story = {
  args: { openDelay: 0, truncatedOnly: true },
  render: (args) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, width: 160 }}>
      {["Users", "Customer support conversations archive"].map((label) => (
        <Tooltip key={label} {...args} content={label}>
          <span
            tabIndex={0}
            style={{ display: "block", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}
          >
            {label}
          </span>
        </Tooltip>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.hover(canvas.getByText("Users"));
    await new Promise((r) => setTimeout(r, 100));
    await expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    await userEvent.unhover(canvas.getByText("Users"));
    await userEvent.hover(canvas.getByText("Customer support conversations archive"));
    await expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Customer support conversations archive"
    );
  },
};

export const Disabled: Story = {
  args: { disabled: true, openDelay: 0 },
  play: async ({ canvasElement }) => {
    await userEvent.hover(within(canvasElement).getByRole("button", { name: "Delete" }));
    await new Promise((r) => setTimeout(r, 100));
    await expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  },
};
