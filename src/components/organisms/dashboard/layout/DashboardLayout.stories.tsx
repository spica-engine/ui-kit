import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import Dashboard from "./DashboardLayout";

const barData = (label: string, values: number[]) => ({
  labels: ["Mon", "Tue", "Wed", "Thu", "Fri"],
  datasets: [{ label, data: values, backgroundColor: "#4f6ef7" }],
});

const dashboards = [
  { id: "requests", ratio: "4/2", data: barData("Requests", [12, 19, 3, 5, 2]) },
  { id: "errors", ratio: "4/2", data: barData("Errors", [1, 4, 2, 0, 3]) },
];

const seededLayout = [
  { i: "requests", x: 0, y: 0, w: 4, h: 3 },
  { i: "errors", x: 4, y: 0, w: 4, h: 3 },
];

const meta = {
  title: "Organisms/Dashboard",
  component: Dashboard,
  args: { dashboards },
  argTypes: {
    dashboards: { control: "object", description: "`{ id, ratio: 'w/h', data?, options?, headerProps? }[]`" },
  },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Dashboard>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The layout is only read from `localStorage["dashboardLayout"]`; this story seeds it.
 * See `NoSavedLayout` for what consumers get on first load.
 */
export const Default: Story = {
  beforeEach: () => {
    const prev = localStorage.getItem("dashboardLayout");
    localStorage.setItem("dashboardLayout", JSON.stringify(seededLayout));
    return () => {
      if (prev === null) localStorage.removeItem("dashboardLayout");
      else localStorage.setItem("dashboardLayout", prev);
    };
  },
  parameters: {
    // KNOWN BUG: DashboardItem's charts render <canvas> without accessible text, and the
    // header text has insufficient contrast in some palettes; tracked in the bug report.
    a11y: { test: "todo" },
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll("canvas").length).toBe(2);
    // KNOWN BUG: header title is hard-coded to "Title" regardless of item data.
    await expect(within(canvasElement).getAllByText("Title")).toHaveLength(2);
  },
};

/** KNOWN BUG: with no saved layout, nothing renders (initial layout generation is commented out). */
export const NoSavedLayout: Story = {
  beforeEach: () => {
    const prev = localStorage.getItem("dashboardLayout");
    localStorage.removeItem("dashboardLayout");
    return () => {
      if (prev !== null) localStorage.setItem("dashboardLayout", prev);
    };
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll("canvas").length).toBe(0);
  },
};
