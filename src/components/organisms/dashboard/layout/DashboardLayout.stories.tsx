import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";
import Dashboard from "./DashboardLayout";

const barData = (label: string, values: number[]) => ({
  labels: ["Mon", "Tue", "Wed", "Thu", "Fri"],
  datasets: [{ label, data: values, backgroundColor: "#4f6ef7" }],
});

const dashboards = [
  { id: "requests", ratio: "4/2", title: "Requests", data: barData("Requests", [12, 19, 3, 5, 2]) },
  { id: "errors", ratio: "4/2", title: "Errors", data: barData("Errors", [1, 4, 2, 0, 3]) },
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
    dashboards: {
      control: "object",
      description: "`{ id, ratio: 'w/h', title?, type?, data?, options?, headerProps? }[]`",
    },
    storageKey: { control: "text", description: "localStorage key (null disables persistence)" },
    defaultTitle: { control: "text" },
  },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Dashboard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A saved layout in `localStorage["dashboardLayout"]` is restored. */
export const Default: Story = {
  beforeEach: () => {
    const prev = localStorage.getItem("dashboardLayout");
    localStorage.setItem("dashboardLayout", JSON.stringify(seededLayout));
    return () => {
      if (prev === null) localStorage.removeItem("dashboardLayout");
      else localStorage.setItem("dashboardLayout", prev);
    };
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll("canvas").length).toBe(2));
    // Each item shows its own title.
    await expect(within(canvasElement).getByText("Requests")).toBeInTheDocument();
    await expect(within(canvasElement).getByText("Errors")).toBeInTheDocument();
  },
};

/** Without a saved layout, positions are generated from each item's `ratio`. */
export const NoSavedLayout: Story = {
  beforeEach: () => {
    const prev = localStorage.getItem("dashboardLayout");
    localStorage.removeItem("dashboardLayout");
    return () => {
      if (prev !== null) localStorage.setItem("dashboardLayout", prev);
      else localStorage.removeItem("dashboardLayout");
    };
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll("canvas").length).toBe(2));
    // Width comes from the container, not window.innerWidth.
    const grid = canvasElement.querySelector(".react-grid-layout") as HTMLElement;
    await expect(Math.abs(grid.offsetWidth - canvasElement.clientWidth)).toBeLessThan(40);
  },
};

/** `storageKey` scopes persistence; items without `title` use `defaultTitle`. */
export const CustomStorageKey: Story = {
  args: {
    storageKey: "story-dashboard",
    defaultTitle: "Untitled",
    dashboards: dashboards.map(({ title: _title, ...item }) => item),
  },
  beforeEach: () => () => localStorage.removeItem("story-dashboard"),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(within(canvasElement).getAllByText("Untitled")).toHaveLength(2));
    await waitFor(() => expect(localStorage.getItem("story-dashboard")).not.toBeNull());
  },
};
