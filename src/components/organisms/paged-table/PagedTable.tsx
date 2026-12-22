import { ReactElement, ReactNode, useEffect, useState } from "react";
import { cx } from "@utils/cx";
import Pagination from "@molecules/pagination/Pagination";
import Table, { TableProps } from "../table/Table";
import styles from "./PagedTable.module.scss";

export type TypePagedTable<TRow = any> = Omit<TableProps<TRow>, "data"> & {
  /** All rows (client-side), or just the current page's rows when `serverSide`. */
  rows: TRow[];
  /** Rows per page (default 25). */
  pageSize?: number;
  /** Controlled current page (1-based). */
  page?: number;
  /** Initial page when uncontrolled (default 1). */
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  /** Offer a page-size select with these options. */
  pageSizeOptions?: number[];
  onPageSizeChange?: (pageSize: number) => void;
  /** `rows` is already the current page; `total` is the number of rows on the server. */
  serverSide?: boolean;
  /** Total number of rows (server-side mode). Defaults to `rows.length`. */
  total?: number;
  /** Text shown when there are no rows (ignored when `emptyState` is given). */
  emptyText?: ReactNode;
  /** Show "1–25 of 601" next to the pagination (default true). */
  showRange?: boolean;
  /** Accessible name of the pagination landmark. */
  paginationLabel?: string;
  /** Pages shown on each side of the current page. */
  siblingCount?: number;
  className?: string;
};

/** The `Table` organism with pagination: client-side slicing or server-side pages. */
const PagedTable = <TRow = any,>({
  rows,
  pageSize: pageSizeProp = 25,
  page: pageProp,
  defaultPage = 1,
  onPageChange,
  pageSizeOptions,
  onPageSizeChange,
  serverSide = false,
  total: totalProp,
  emptyText = "No results",
  showRange = true,
  paginationLabel = "Table pagination",
  siblingCount,
  className,
  emptyState,
  ...tableProps
}: TypePagedTable<TRow>): ReactElement => {
  const [innerPage, setInnerPage] = useState(defaultPage);
  const [pageSize, setPageSize] = useState(pageSizeProp);
  useEffect(() => setPageSize(pageSizeProp), [pageSizeProp]);

  const total = serverSide ? totalProp ?? rows.length : rows.length;
  const pageCount = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
  // Clamp: the data may shrink under the current page (e.g. after filtering).
  const page = Math.min(Math.max(1, pageProp ?? innerPage), pageCount);

  const changePage = (next: number) => {
    if (pageProp === undefined) setInnerPage(next);
    onPageChange?.(next);
  };

  const changePageSize = (next: number) => {
    setPageSize(next);
    onPageSizeChange?.(next);
    changePage(1);
  };

  const data = serverSide ? rows : rows.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className={cx(styles.pagedTable, className)}>
      <Table<TRow>
        {...tableProps}
        data={data}
        emptyState={emptyState ?? { title: emptyText }}
      />
      {total > 0 && (
        <Pagination
          className={styles.pagination}
          aria-label={paginationLabel}
          page={page}
          pageSize={pageSize}
          total={total}
          onPageChange={changePage}
          siblingCount={siblingCount}
          showRange={showRange}
          pageSizeOptions={pageSizeOptions}
          onPageSizeChange={pageSizeOptions?.length ? changePageSize : undefined}
          disabled={tableProps.loading}
        />
      )}
    </div>
  );
};

export default PagedTable;
