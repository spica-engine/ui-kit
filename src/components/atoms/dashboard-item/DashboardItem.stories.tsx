import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import DashboardItem from "./DashboardItem";
import Button from "../button/Button";

const meta = {
  title: "Atoms/DashboardItem",
  component: DashboardItem,
  args: {
    headerProps: { content: "Weekly requests" },
    chartProps: {
      type: "bar",
      data: {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri"],
        datasets: [{ label: "Requests", data: [12, 19, 3, 5, 2], backgroundColor: "#1a2448" }],
      },
      options: { animation: false },
    },
  },
  argTypes: {
    headerProps: { control: "object", description: "`content` (title) and optional `suffix` node" },
    chartProps: { control: "object", description: "Props for the inner Chart (type, data, options)" },
  },
  decorators: [(Story) => <div style={{ width: 480, height: 320 }}><Story /></div>],
} satisfies Meta<typeof DashboardItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { onSettingsClick: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Weekly requests")).toBeInTheDocument();
    // The chart canvas is named after the header title.
    await expect(canvas.getByRole("img", { name: "Weekly requests" })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Settings" }));
    await expect(args.onSettingsClick).toHaveBeenCalledTimes(1);
  },
};

export const CustomSuffix: Story = {
  args: {
    headerProps: {
      content: "Weekly requests",
      suffix: <Button variant="text">Refresh</Button>,
    },
  },
};

export const LineChart: Story = {
  args: {
    chartProps: {
      type: "line",
      data: {
        labels: ["00", "04", "08", "12", "16", "20"],
        datasets: [{ label: "Latency", data: [120, 90, 140, 200, 160, 110], borderColor: "#3b82f6" }],
      },
      options: { animation: false },
    },
  },
};
