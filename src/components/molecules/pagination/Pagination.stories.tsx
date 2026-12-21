import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import Pagination, { getPaginationItems, TypePagination } from "./Pagination";

const onPageChange = fn();
const onPageSizeChange = fn();

/** Keeps `page` (and `pageSize`) in local state so the controls are interactive. */
const Controlled = (args: TypePagination) => {
  const [page, setPage] = useState(args.page);
  const [pageSize, setPageSize] = useState(args.pageSize);
  useEffect(() => setPage(args.page), [args.page]);
  return (
    <Pagination
      {...args}
      page={page}
      pageSize={pageSize}
      onPageChange={(p) => {
        setPage(p);
        onPageChange(p);
      }}
      onPageSizeChange={
        args.onPageSizeChange
          ? (size) => {
              setPageSize(size);
              setPage(1);
              onPageSizeChange(size);
            }
          : undefined
      }
    />
  );
};

const meta = {
  title: "Molecules/Pagination",
  component: Pagination,
  args: { page: 1, pageCount: 10, onPageChange: fn(), siblingCount: 1 },
  argTypes: {
    compact: { control: "inline-radio", options: [false, true, "auto"] },
    siblingCount: { control: { type: "number", min: 0, max: 3 } },
  },
  render: (args) => <Controlled {...args} />,
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole("navigation", { name: "Pagination" });
    await expect(nav).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "Page 1" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    await expect(canvas.getByRole("button", { name: "Previous page" })).toBeDisabled();

    await userEvent.click(canvas.getByRole("button", { name: "Next page" }));
    await expect(onPageChange).toHaveBeenLastCalledWith(2);
    await expect(canvas.getByRole("button", { name: "Page 2" })).toHaveAttribute(
      "aria-current",
      "page"
    );

    await userEvent.click(canvas.getByRole("button", { name: "Page 10" }));
    await expect(onPageChange).toHaveBeenLastCalledWith(10);
    await expect(canvas.getByRole("button", { name: "Next page" })).toBeDisabled();

    // Keyboard: Tab to "Previous page" and activate it with Enter.
    canvas.getByRole("button", { name: "Previous page" }).focus();
    await userEvent.keyboard("{Enter}");
    await expect(onPageChange).toHaveBeenLastCalledWith(9);
  },
};

/** Ellipses collapse long page ranges around the current page. */
export const ManyPages: Story = {
  args: { page: 12, pageCount: 40 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const names = canvas
      .getAllByRole("button", { name: /^Page \d+$/ })
      .map((b) => b.getAttribute("aria-label"));
    await expect(names).toEqual(["Page 1", "Page 11", "Page 12", "Page 13", "Page 40"]);
    await expect(getPaginationItems(1, 40)).toEqual([1, 2, 3, 4, 5, "end-ellipsis", 40]);
    await expect(getPaginationItems(40, 40)).toEqual([1, "start-ellipsis", 36, 37, 38, 39, 40]);
    await expect(getPaginationItems(3, 5)).toEqual([1, 2, 3, 4, 5]);
  },
};

/** Total + page size: range text and a page-size select. */
export const WithRangeAndPageSize: Story = {
  args: {
    page: 1,
    pageCount: undefined,
    total: 601,
    pageSize: 25,
    showRange: true,
    pageSizeOptions: [10, 25, 50, 100],
    onPageSizeChange: fn(),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("1–25 of 601")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Page 25" })).toBeInTheDocument();

    await userEvent.click(canvas.getByRole("button", { name: "Page 2" }));
    await expect(canvas.getByText("26–50 of 601")).toBeVisible();

    await userEvent.selectOptions(canvas.getByLabelText("Rows per page"), "100");
    await expect(onPageSizeChange).toHaveBeenLastCalledWith(100);
    await expect(canvas.getByText("1–100 of 601")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Page 7" })).toBeInTheDocument();
  },
};

/** Only previous/next and "Page N of M". */
export const Compact: Story = {
  args: { compact: true, page: 3, pageCount: 25 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Page 3 of 25")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Page 3" })).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Next page" }));
    await expect(canvas.getByText("Page 4 of 25")).toBeVisible();
  },
};

/** With `compact="auto"` (default) the layout switches by itself in a narrow container. */
export const NarrowContainer: Story = {
  args: {
    page: 5,
    pageCount: undefined,
    total: 601,
    pageSize: 25,
    showRange: true,
  },
  decorators: [
    (Story) => (
      <div style={{ width: 300, border: "1px dashed var(--color-border-mid)", padding: 8 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Page 5 of 25")).toBeVisible();
    const nav = canvas.getByRole("navigation");
    await expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth);
  },
};

export const Disabled: Story = {
  args: { disabled: true, page: 2 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Next page" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Page 3" })).toBeDisabled();
  },
};

export const SinglePage: Story = {
  args: { page: 1, pageCount: 1 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Previous page" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Next page" })).toBeDisabled();
  },
};

/** Dark theme (axe checks contrast here too). */
export const DarkTheme: Story = {
  ...WithRangeAndPageSize,
  args: { ...WithRangeAndPageSize.args, page: 3 },
  globals: { theme: "dark" },
  play: undefined,
};
