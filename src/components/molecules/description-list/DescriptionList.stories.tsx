import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import DescriptionList, { TypeDescriptionItem } from "./DescriptionList";
import Badge from "../../atoms/badge/Badge";

const items: TypeDescriptionItem[] = [
  { label: "Name", value: "Quarterly report" },
  { label: "Status", value: <Badge tone="success" dot>Published</Badge> },
  { label: "Identifier", value: "a3f9c2e1-77b4-4d1e-9c0a-5e2b8d6f1a90", copyable: true },
  { label: "Owner", value: "Jordan Lee", hint: "Can edit and share" },
  { label: "Description", value: "" },
  { label: "Created", value: "March 4, 2026, 09:12" },
];

const meta = {
  title: "Molecules/DescriptionList",
  component: DescriptionList,
  args: { items, layout: "horizontal", columns: 2 },
  argTypes: {
    layout: { control: "inline-radio", options: ["horizontal", "vertical", "grid"] },
    columns: { control: { type: "number", min: 1, max: 6 } },
    items: { control: false },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 720 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DescriptionList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const list = canvasElement.querySelector("dl") as HTMLElement;
    await expect(list.querySelectorAll("dt")).toHaveLength(6);
    await expect(list.querySelectorAll("dd")).toHaveLength(6);
    // Label beside value.
    const name = canvas.getByText("Name");
    const value = canvas.getByText("Quarterly report");
    await expect(value.getBoundingClientRect().left).toBeGreaterThan(name.getBoundingClientRect().right);
    // Empty values show a dash.
    const description = canvas.getByText("Description").closest("div") as HTMLElement;
    await expect(within(description).getByText("—")).toBeVisible();
    await expect(canvas.getByText("Can edit and share")).toBeVisible();
  },
};

/** Copyable values get a copy button; a polite live region confirms. */
export const Copyable: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "Copy Identifier" });
    await expect(canvas.getAllByRole("button")).toHaveLength(1);
    await userEvent.click(button);
    const status = canvas.getByRole("status");
    await expect(status).toHaveAttribute("aria-live", "polite");
    await waitFor(() => expect(status.textContent).toMatch(/Identifier copied|Copy failed/));
    // Keyboard reaches the copy button.
    button.blur();
    await userEvent.tab();
    await expect(button).toHaveFocus();
  },
};

export const Vertical: Story = {
  args: { layout: "vertical" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Quarterly report").getBoundingClientRect().top).toBeGreaterThan(
      canvas.getByText("Name").getBoundingClientRect().bottom - 1
    );
  },
};

/** Grid: up to `columns` columns, fewer when the container is narrow. */
export const Grid: Story = {
  args: { layout: "grid", columns: 3 },
  play: async ({ canvasElement }) => {
    const dl = canvasElement.querySelector("dl") as HTMLElement;
    const columns = getComputedStyle(dl).gridTemplateColumns.split(" ").length;
    await expect(columns).toBe(3);
  },
};

export const GridNarrow: Story = {
  args: { layout: "grid", columns: 3 },
  decorators: [
    (Story) => (
      <div style={{ width: 300 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const dl = canvasElement.querySelector("dl") as HTMLElement;
    await expect(getComputedStyle(dl).gridTemplateColumns.split(" ")).toHaveLength(1);
  },
};

/** In a narrow container the horizontal layout stacks labels above values. */
export const HorizontalNarrow: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 280 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Quarterly report").getBoundingClientRect().top).toBeGreaterThan(
      canvas.getByText("Name").getBoundingClientRect().bottom - 1
    );
  },
};

/** Long values wrap; nothing overflows the container. */
export const LongValues: Story = {
  args: {
    items: [
      {
        label: "Address",
        value:
          "https://example.com/a/very/long/address/without/any/spaces/that/must/wrap/somewhere/sensible",
        copyable: true,
      },
      {
        label: "A label that is considerably longer than the others in this list",
        value:
          "A long paragraph of text describing the item in detail, so that the value column needs to wrap onto several lines instead of overflowing.",
      },
      { label: "Token", value: "x".repeat(120), copyable: true },
    ],
  },
  decorators: [
    (Story) => (
      <div data-testid="box" style={{ width: 420 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const box = within(canvasElement).getByTestId("box");
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth + 1);
  },
};

/** `emptyText` changes the placeholder for empty values. */
export const CustomEmptyText: Story = {
  args: {
    emptyText: "Not set",
    items: [
      { label: "Region", value: null },
      { label: "Timezone", value: undefined },
    ],
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getAllByText("Not set")).toHaveLength(2);
  },
};

export const DarkTheme: Story = {
  globals: { theme: "dark" },
};

export const RTL: Story = {
  globals: { direction: "rtl" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(document.documentElement.dir).toBe("rtl"));
    // Label on the right, value to its left.
    await expect(canvas.getByText("Name").getBoundingClientRect().left).toBeGreaterThan(
      canvas.getByText("Quarterly report").getBoundingClientRect().right
    );
  },
};
