import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import PagedTable from "./PagedTable";
import type { TableColumn } from "../table/Table";

type Order = { id: number; customer: string; amount: string };

const customers = ["Ada", "Alan", "Grace", "Linus", "Margaret", "Ken", "Barbara"];
const orders: Order[] = Array.from({ length: 53 }, (_, i) => ({
  id: i + 1,
  customer: customers[i % customers.length],
  amount: `$${((i * 37) % 500) + 10}.00`,
}));

const columns: TableColumn<Order>[] = [
  { key: "id", header: "ID", width: "80px", renderCell: ({ row }) => `#${row.id}` },
  { key: "customer", header: "Customer", width: "160px", renderCell: ({ row }) => row.customer },
  { key: "amount", header: "Amount", width: "120px", renderCell: ({ row }) => row.amount },
];

const meta = {
  title: "Organisms/PagedTable",
  component: PagedTable,
  args: {
    rows: orders,
    columns,
    pageSize: 10,
    onPageChange: fn(),
    noResizeableColumns: ["id", "customer", "amount"],
  },
  argTypes: { rows: { control: false }, columns: { control: false } },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 560, overflowWrap: "anywhere" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PagedTable<Order>>;

export default meta;
type Story = StoryObj<typeof meta>;

const bodyRows = (canvasElement: HTMLElement) => within(canvasElement).getAllByRole("row").slice(1);

/** Client-side: all rows are passed and sliced per page. */
export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(bodyRows(canvasElement)).toHaveLength(10);
    await expect(canvas.getByText("#1")).toBeVisible();
    await expect(canvas.getByText("1–10 of 53")).toBeVisible();

    const nav = canvas.getByRole("navigation", { name: "Table pagination" });
    await userEvent.click(within(nav).getByRole("button", { name: "Page 2" }));
    await expect(args.onPageChange).toHaveBeenLastCalledWith(2);
    await expect(canvas.getByText("#11")).toBeVisible();
    await expect(canvas.queryByText("#1")).toBeNull();

    // Last page holds the remainder.
    await userEvent.click(within(nav).getByRole("button", { name: "Page 6" }));
    await expect(bodyRows(canvasElement)).toHaveLength(3);
    await expect(canvas.getByText("51–53 of 53")).toBeVisible();
  },
};

export const WithPageSizeSelect: Story = {
  args: { pageSizeOptions: [10, 25, 50], onPageSizeChange: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Next page" }));
    await userEvent.selectOptions(canvas.getByLabelText("Rows per page"), "25");
    await expect(args.onPageSizeChange).toHaveBeenLastCalledWith(25);
    await expect(bodyRows(canvasElement)).toHaveLength(25);
    await expect(canvas.getByText("1–25 of 53")).toBeVisible();
  },
};

/** Server-side: `rows` is the current page; `total` and `onPageChange` drive fetching. */
export const ServerSide: Story = {
  render: function Render(args) {
    const [page, setPage] = useState(1);
    const [rows, setRows] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
      setLoading(true);
      const timer = setTimeout(() => {
        setRows(orders.slice((page - 1) * 10, page * 10));
        setLoading(false);
      }, 50);
      return () => clearTimeout(timer);
    }, [page]);
    return (
      <PagedTable<Order>
        {...args}
        serverSide
        total={orders.length}
        rows={rows}
        loading={loading}
        page={page}
        onPageChange={(p) => {
          setPage(p);
          args.onPageChange?.(p);
        }}
      />
    );
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByText("#1")).toBeVisible());
    await userEvent.click(canvas.getByRole("button", { name: "Page 3" }));
    await expect(args.onPageChange).toHaveBeenLastCalledWith(3);
    await waitFor(() => expect(canvas.getByText("#21")).toBeVisible());
    await expect(canvas.getByText("21–30 of 53")).toBeVisible();
    await expect(bodyRows(canvasElement)).toHaveLength(10);
  },
};

/** Controlled page from the outside. */
export const Controlled: Story = {
  render: function Render(args) {
    const [page, setPage] = useState(4);
    return (
      <>
        <p style={{ margin: "0 0 8px" }}>Current page: {page}</p>
        <PagedTable<Order> {...args} page={page} onPageChange={setPage} />
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("#31")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Previous page" }));
    await expect(canvas.getByText("Current page: 3")).toBeVisible();
    await expect(canvas.getByText("#21")).toBeVisible();
  },
};

export const Empty: Story = {
  args: { rows: [], emptyText: "No orders match your filters" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("No orders match your filters")).toBeVisible();
    await expect(canvas.queryByRole("navigation")).toBeNull();
  },
};

/** In a narrow container the pagination switches to its compact layout. */
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 400 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Page 1 of 6")).toBeVisible();
  },
};

/** Dark theme (axe checks contrast here too). */
export const DarkTheme: Story = {
  args: { pageSizeOptions: [10, 25, 50], onPageSizeChange: fn() },
  globals: { theme: "dark" },
};
