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
