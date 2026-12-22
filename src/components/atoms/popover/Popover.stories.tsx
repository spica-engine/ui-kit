import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within, screen } from "storybook/test";
import Popover from "./Popover";
import Button from "../button/Button";
import Text from "../text/Text";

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
  title: "Atoms/Popover",
  component: Popover,
  args: {
    placement: "bottom",
    trigger: "click",
    arrow: false,
    content: <Text>Popover content</Text>,
    children: <Button>Toggle popover</Button>,
    onClose: fn(),
  },
  argTypes: {
    placement: { control: "select", options: placements },
    arrowPlacement: { control: "select", options: placements },
    trigger: { control: "inline-radio", options: ["click", "hover"] },
    open: { control: "boolean", description: "Controlled open state (leave unset for uncontrolled)" },
    arrow: { control: "boolean" },
    content: { control: false },
    children: { control: false },
  },
  decorators: [
    (Story) => (
      <div style={{ padding: 80, display: "flex", justifyContent: "center" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Popover>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Toggle popover" }));
    await expect(await screen.findByText("Popover content")).toBeVisible();
    // Escape closes it.
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByText("Popover content")).not.toBeInTheDocument());
    await expect(args.onClose).toHaveBeenCalledTimes(1);

    // Outside click closes it too.
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Toggle popover" }));
    await screen.findByText("Popover content");
    await userEvent.pointer({ keys: "[MouseLeft]", target: document.body, coords: { x: 2, y: 2 } });
    await waitFor(() => expect(screen.queryByText("Popover content")).not.toBeInTheDocument());
    await expect(args.onClose).toHaveBeenCalledTimes(2);
  },
};

/** A non-focusable trigger (plain text) becomes a keyboard-operable button. */
export const TextTrigger: Story = {
  args: { children: <span>More info</span> },
  play: async ({ canvasElement, args }) => {
    const trigger = within(canvasElement).getByRole("button", { name: "More info" });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    await expect(await screen.findByText("Popover content")).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByText("Popover content")).not.toBeInTheDocument());
    await expect(args.onClose).toHaveBeenCalledTimes(1);
  },
};

/** Clicking inside the popover content is not an outside click. */
export const ClickInsideContent: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Toggle popover" }));
    await userEvent.click(await screen.findByText("Popover content"));
    await expect(screen.getByText("Popover content")).toBeVisible();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};

export const HoverTrigger: Story = {
  args: { trigger: "hover", children: <Button>Hover me</Button> },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("button", { name: "Hover me" });
    await userEvent.hover(trigger);
    await expect(await screen.findByText("Popover content")).toBeVisible();
    await userEvent.unhover(trigger);
    await waitFor(() => expect(screen.queryByText("Popover content")).not.toBeInTheDocument());
  },
};

export const WithArrow: Story = {
  args: { arrow: true, open: true },
};

export const Placements: Story = {
  args: { open: true },
  render: (args) => (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 160px)", gap: 80 }}>
      {(["top", "right", "bottom", "left"] as const).map((placement) => (
        <Popover
          key={placement}
          {...args}
          placement={placement}
          content={<Text>{placement}</Text>}
          children={<Button>{placement}</Button>}
        />
      ))}
    </div>
  ),
};
