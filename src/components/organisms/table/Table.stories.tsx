import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import Table, { TableColumn } from "./Table";
import Button from "../../atoms/button/Button";
import Checkbox from "../../atoms/checkbox/Checkbox";

type User = { id: number; name: string; email: string; role: string };

const users: User[] = [
  { id: 1, name: "Ada Lovelace", email: "ada@example.com", role: "Admin" },
  { id: 2, name: "Alan Turing", email: "alan@example.com", role: "Editor" },
  { id: 3, name: "Grace Hopper", email: "grace@example.com", role: "Viewer" },
];

const columns: TableColumn<User>[] = [
  { key: "id", header: "ID", width: "70px", renderCell: ({ row }) => row.id },
  { key: "name", header: "Name", width: "180px", renderCell: ({ row }) => row.name },
  { key: "email", header: "Email", width: "220px", renderCell: ({ row }) => row.email },
  { key: "role", header: "Role", renderCell: ({ row }) => row.role },
];

const meta = {
  title: "Organisms/Table",
  component: Table,
  args: {
    columns,
    data: users,
    loading: false,
    skeletonRowCount: 5,
    onRowClick: fn(),
  },
  argTypes: {
    loading: { control: "boolean" },
    skeletonRowCount: { control: { type: "number", min: 1, max: 20 } },
    fixedColumns: { control: "object" },
    noResizeableColumns: { control: "object" },
    saveToLocalStorage: { control: "object" },
    emptyState: { control: "object" },
    columns: { control: false },
    data: { control: "object" },
    // deprecated no-ops
    columnClassName: { table: { disable: true } },
    isCellFocusable: { table: { disable: true } },
    onCellKeyDown: { table: { disable: true } },
  },
} satisfies Meta<typeof Table<User>>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("columnheader")).toHaveLength(4);
    await expect(canvas.getAllByRole("row")).toHaveLength(4); // header + 3
    await userEvent.click(canvas.getByText("Alan Turing"));
    await expect(args.onRowClick).toHaveBeenCalledWith(
      expect.objectContaining({ row: users[1], rowIndex: 1 })
    );
  },
};

export const Loading: Story = {
  args: { loading: true, skeletonRowCount: 3 },
  play: async ({ canvasElement, args }) => {
    const rows = within(canvasElement).getAllByRole("row");
    await expect(rows).toHaveLength(4); // header + 3 skeleton rows
    await userEvent.click(rows[1]);
    await expect(args.onRowClick).not.toHaveBeenCalled();
  },
};

export const Empty: Story = {
  args: {
    data: [],
    emptyState: {
      title: "No users yet",
      description: "Invite your team to get started.",
      actions: <Button>Invite</Button>,
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("No users yet")).toBeVisible();
  },
};

export const FixedAndNonResizableColumns: Story = {
  args: { fixedColumns: ["id", "name"], noResizeableColumns: ["id"] },
};

/** Column resize via mouse drag on the header resizer handle. */
export const ResizeColumn: Story = {
  args: { onRowClick: undefined },
  play: async ({ canvasElement }) => {
    const nameHeader = within(canvasElement).getByRole("columnheader", { name: /^Name/ });
    const resizer = nameHeader.querySelector('[class*="thResizer"]') as HTMLElement;
    const col = canvasElement.querySelectorAll("col")[1] as HTMLElement;
    await expect(col.style.width).toBe("180px");
    const { x, y } = resizer.getBoundingClientRect();
    resizer.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, clientX: x, clientY: y }));
    window.dispatchEvent(new MouseEvent("mousemove", { clientX: x + 60, clientY: y }));
    window.dispatchEvent(new MouseEvent("mouseup", { clientX: x + 60, clientY: y }));
    await waitFor(() => expect(col.style.width).toBe("240px"));
  },
};

/** Interactive cells: renderCell can return any component. */
export const InteractiveCells: Story = {
  render: function Render(args) {
    const onToggle = fn();
    const cols: TableColumn<User>[] = [
      {
        key: "select",
        header: "Select",
        width: "80px",
        renderCell: ({ row }) => <Checkbox aria-label={`Select ${row.name}`} onChange={onToggle} />,
      },
      ...columns.slice(1),
      {
        key: "actions",
        header: "Actions",
        renderCell: ({ row }) => (
          <Button
            variant="text"
            onClick={(e) => {
              e.stopPropagation();
              args.onRowClick?.({ row, rowIndex: -1, event: e as never });
            }}
          >
            Edit
          </Button>
        ),
      },
    ];
    return <Table {...args} columns={cols as typeof args.columns} />;
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getAllByRole("button", { name: "Edit" })[2]);
    await expect(args.onRowClick).toHaveBeenCalledWith(expect.objectContaining({ row: users[2], rowIndex: -1 }));
    // Row checkboxes are named.
    await expect(canvas.getByRole("checkbox", { name: `Select ${users[0].name}` })).toBeInTheDocument();
  },
};

/** Clickable rows are focusable and activated with Enter. */
export const KeyboardRowActivation: Story = {
  play: async ({ canvasElement, args }) => {
    const rows = within(canvasElement).getAllByRole("row");
    rows[2].focus();
    await userEvent.keyboard("{Enter}");
    await expect(args.onRowClick).toHaveBeenCalledWith(expect.objectContaining({ rowIndex: 1 }));
  },
};

/** The column resizer is a focusable separator: arrow keys resize the column. */
export const KeyboardResize: Story = {
  args: { onRowClick: undefined },
  play: async ({ canvasElement }) => {
    const resizer = within(canvasElement).getByRole("separator", { name: "Resize Name column" });
    const col = canvasElement.querySelectorAll("col")[1] as HTMLElement;
    await expect(col.style.width).toBe("180px");
    resizer.focus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    await waitFor(() => expect(col.style.width).toBe("200px"));
    await userEvent.keyboard("{ArrowLeft}");
    await waitFor(() => expect(col.style.width).toBe("190px"));
  },
};
