import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import Timeline from "./Timeline";

const to = new Date("2026-01-01T12:00:00Z");
const from = new Date(to.getTime() - 60 * 60 * 1000);
const labels = Array.from({ length: 12 }, (_, i) => new Date(from.getTime() + i * 5 * 60 * 1000).toISOString());

const data = {
  labels,
  datasets: [
    {
      label: "Requests",
      data: [3, 7, 4, 9, 12, 6, 2, 8, 11, 5, 7, 10],
      backgroundColor: "#4f6ef7",
    },
  ],
};

const meta = {
  title: "Molecules/Timeline",
  component: Timeline,
  args: {
    dateRange: { from, to },
    data,
    showArrows: true,
    onPan: fn(),
    onClickBar: fn(),
    onChangeDateRange: fn(),
  },
  argTypes: {
    showArrows: { control: "boolean" },
    dateRange: { control: "object" },
    annotationRange: { control: "object" },
    data: { control: "object" },
  },
  decorators: [(Story) => <div style={{ width: 700, height: 260 }}><Story /></div>],
  parameters: {
    // KNOWN BUG: from/to date labels are #3b82f6 on white (3.67:1, axe color-contrast) and the
    // chart <canvas> has no accessible name/fallback (axe role-img-alt / canvas title).
    a11y: { test: "todo" },
  },
} satisfies Meta<typeof Timeline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  // KNOWN BUG (also): the pan buttons contain only chevron icons and have no accessible name (axe button-name).
  play: async ({ canvasElement, args }) => {
    const buttons = within(canvasElement).getAllByRole("button");
    await userEvent.click(buttons[0]);
    await expect(args.onPan).toHaveBeenCalledWith("left", expect.any(Number));
    await userEvent.click(buttons[buttons.length - 1]);
    await expect(args.onPan).toHaveBeenLastCalledWith("right", expect.any(Number));
  },
};

export const WithAnnotation: Story = {
  args: {
    annotationRange: {
      from: new Date(from.getTime() + 15 * 60 * 1000),
      to: new Date(from.getTime() + 30 * 60 * 1000),
    },
  },
};

export const WithoutArrows: Story = {
  args: { showArrows: false },
  parameters: { a11y: { test: "todo" } }, // KNOWN BUG: see meta.
};
