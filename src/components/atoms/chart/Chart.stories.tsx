import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import ChartComponent from "./Chart";

const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Thin wrapper around Chart.js (`chart.js/auto`) that renders onto a `<canvas>`. */
const meta = {
  title: "Atoms/Chart",
  component: ChartComponent,
  args: {
    type: "line",
    data: {
      labels,
      datasets: [{ label: "Requests", data: [12, 19, 3, 5, 2, 3, 9], borderColor: "#1a2448" }],
    },
    options: { responsive: true, animation: false },
    style: { maxWidth: 560 },
  },
  argTypes: {
    type: { control: "select", options: ["line", "bar", "pie", "doughnut", "radar", "polarArea"] },
    data: { control: "object" },
    options: { control: "object" },
    plugins: { control: false },
  },
} satisfies Meta<typeof ChartComponent>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Line: Story = {
  play: async ({ canvasElement }) => {
    const canvas = canvasElement.querySelector("canvas")!;
    await waitFor(() => expect(canvas.width).toBeGreaterThan(0));
    // Exposed as an image named after its datasets (or `aria-label`).
    await expect(canvas).toHaveAttribute("role", "img");
    await expect(canvas).toHaveAccessibleName("line chart: Requests");
  },
};

export const WithAriaLabel: Story = {
  args: { "aria-label": "Requests per day", description: "Requests peak on Tuesday." },
  play: async ({ canvasElement }) => {
    const canvas = canvasElement.querySelector("canvas")!;
    await expect(canvas).toHaveAccessibleName("Requests per day");
  },
};

export const Bar: Story = {
  args: {
    type: "bar",
    data: {
      labels,
      datasets: [
        { label: "Success", data: [5, 8, 6, 9, 7, 4, 6], backgroundColor: "#10b981" },
        { label: "Error", data: [1, 2, 0, 3, 1, 0, 2], backgroundColor: "#ef4444" },
      ],
    },
  },
};

export const Doughnut: Story = {
  args: {
    type: "doughnut",
    data: {
      labels: ["Images", "Video", "Docs"],
      datasets: [{ data: [55, 30, 15], backgroundColor: ["#1a2448", "#3b82f6", "#f59e0b"] }],
    },
    style: { maxWidth: 320 },
  },
};
