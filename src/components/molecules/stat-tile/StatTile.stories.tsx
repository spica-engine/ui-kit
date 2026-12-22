import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import StatTile from "./StatTile";

const trend = [12, 14, 13, 17, 16, 19, 22, 21, 25, 27];

const meta = {
  title: "Molecules/StatTile",
  component: StatTile,
  args: {
    label: "Active users",
    value: "12,480",
    delta: { value: 12 },
  },
  argTypes: { icon: { control: "text" }, sparkline: { control: "object" } },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 260 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof StatTile>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tile = canvas.getByRole("group", { name: "Active users" });
    await expect(tile).toHaveTextContent("12,480");
    await expect(canvas.getByText("up 12% from previous period")).toBeInTheDocument();
  },
};

export const WithSparkline: Story = {
  args: { icon: "person", sparkline: trend, sparklineLabel: "Trend over the last 10 days, rising" },
  play: async ({ canvasElement }) => {
    const chart = within(canvasElement).getByRole("img", {
      name: "Trend over the last 10 days, rising",
    });
    await expect(chart.querySelector("polyline")?.getAttribute("points")?.split(" ")).toHaveLength(10);
  },
};

export const Negative: Story = {
  args: {
    label: "Revenue",
    value: "$8,240",
    delta: { value: -4.5 },
    sparkline: [30, 28, 29, 26, 24, 25, 22],
    comparisonLabel: "from last week",
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("down 4.5% from last week")
    ).toBeInTheDocument();
  },
};

/** For metrics where lower is better, `invert` makes a decrease green. */
export const InvertedDelta: Story = {
  args: {
    label: "Average response time",
    value: "182 ms",
    delta: { value: -18, format: (v) => `${v} ms`, invert: true },
    sparkline: [240, 230, 220, 210, 200, 190, 182],
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("down 18 ms from previous period")
    ).toBeInTheDocument();
  },
};

export const NoChange: Story = {
  args: { label: "Open tickets", value: 42, delta: { value: 0 } },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("no change from previous period")
    ).toBeInTheDocument();
  },
};

export const Loading: Story = {
  args: { loading: true, sparkline: trend },
  play: async ({ canvasElement }) => {
    const tile = within(canvasElement).getByRole("group", { name: "Active users" });
    await expect(tile).toHaveAttribute("aria-busy", "true");
    await expect(tile).not.toHaveTextContent("12,480");
  },
};

export const ValueOnly: Story = { args: { delta: undefined } };

/** A row of tiles. */
export const Grid: Story = {
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 820 }}>
        <Story />
      </div>
    ),
  ],
  render: () => (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
      <StatTile label="Requests" value="1.2M" delta={{ value: 8 }} sparkline={trend} />
      <StatTile label="Errors" value="0.4%" delta={{ value: 0.1, invert: true }} sparkline={[1, 2, 1, 3, 2, 4]} />
      <StatTile label="Storage" value="38 GB" delta={{ value: 0 }} />
      <StatTile label="Sign-ups" value="—" loading />
    </div>
  ),
};

/** Long labels end in an ellipsis; long values wrap. */
export const LongContent: Story = {
  args: {
    label: "A very long metric label that does not fit in the tile",
    value: "123,456,789,012,345,678",
    sparkline: trend,
  },
  decorators: [
    (Story) => (
      <div data-testid="frame" style={{ width: 160 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const frame = within(canvasElement).getByTestId("frame");
    await expect(frame.scrollWidth).toBeLessThanOrEqual(frame.clientWidth);
  },
};
