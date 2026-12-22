import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { useState } from "react";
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
} satisfies Meta<typeof Timeline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Pan left" }));
    await expect(args.onPan).toHaveBeenCalledWith("left", expect.any(Number));
    await userEvent.click(canvas.getByRole("button", { name: "Pan right" }));
    await expect(args.onPan).toHaveBeenLastCalledWith("right", expect.any(Number));
    await expect(canvas.getByRole("img", { name: /^Timeline from/ })).toBeInTheDocument();
  },
};

/** The draggable range bars follow the plot area when the container is resized. */
export const RepositionOnResize: Story = {
  render: function Render(args) {
    const [width, setWidth] = useState(700);
    return (
      <div>
        <button type="button" onClick={() => setWidth(500)}>
          Shrink
        </button>
        <div style={{ width, height: 260 }}>
          <Timeline {...args} />
        </div>
      </div>
    );
  },
  decorators: [(Story) => <Story />],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const chart = canvasElement.querySelector("canvas")!;
    const endBar = () => {
      const bars = canvasElement.querySelectorAll<HTMLElement>("[class*=\"_bar_\"]");
      return bars[bars.length - 1];
    };
    await waitFor(() => expect(endBar()).toBeTruthy());
    const barRight = () => endBar().getBoundingClientRect().left;
    await waitFor(() =>
      expect(Math.abs(barRight() - chart.getBoundingClientRect().right)).toBeLessThan(15)
    );
    await userEvent.click(canvas.getByRole("button", { name: "Shrink" }));
    await waitFor(() =>
      expect(Math.abs(barRight() - chart.getBoundingClientRect().right)).toBeLessThan(15)
    );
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
};
