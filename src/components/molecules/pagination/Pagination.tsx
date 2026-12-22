import { FC, useId } from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import styles from "./Pagination.module.scss";

export type TypePaginationItem = number | "start-ellipsis" | "end-ellipsis";

export type TypePagination = {
  /** Current page, 1-based. */
  page: number;
  /** Number of pages. When omitted it is derived from `total` and `pageSize`. */
  pageCount?: number;
  /** Total number of items (needed for the range text and to derive `pageCount`). */
  total?: number;
  /** Items per page. */
  pageSize?: number;
  onPageChange: (page: number) => void;
  /** Pages shown on each side of the current page (default 1). */
  siblingCount?: number;
  /** Options for the page-size select. The select is shown when this and `onPageSizeChange` are set. */
  pageSizeOptions?: number[];
  onPageSizeChange?: (pageSize: number) => void;
  /** Visible label of the page-size select. */
  pageSizeLabel?: string;
  /** Show "1–25 of 601" (needs `total` and `pageSize`). */
  showRange?: boolean;
  /**
   * `true`: only previous/next and "Page 3 of 25". `"auto"` (default): switches to the
   * compact layout when the component itself is narrower than ~420px.
   */
  compact?: boolean | "auto";
  disabled?: boolean;
  /** Accessible name of the navigation landmark. */
  "aria-label"?: string;
  className?: string;
};

const range = (from: number, to: number): number[] =>
  Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

/** The page buttons to show: first, last, the current page with its siblings, and ellipses. */
export const getPaginationItems = (
  page: number,
  pageCount: number,
  siblingCount = 1
): TypePaginationItem[] => {
  const s = Math.max(0, Math.floor(siblingCount));
  // first + last + current + 2 * siblings + 2 ellipses
  const slots = 2 * s + 5;
  if (pageCount <= slots) return range(1, pageCount);

  const left = Math.max(page - s, 1);
  const right = Math.min(page + s, pageCount);
  const showStart = left > 3;
  const showEnd = right < pageCount - 2;
  const edgeCount = 3 + 2 * s;

  if (!showStart && showEnd) return [...range(1, edgeCount), "end-ellipsis", pageCount];
  if (showStart && !showEnd)
    return [1, "start-ellipsis", ...range(pageCount - edgeCount + 1, pageCount)];
  return [1, "start-ellipsis", ...range(left, right), "end-ellipsis", pageCount];
};

/** Page navigation with previous/next buttons, ellipses and an optional page-size select. */
const Pagination: FC<TypePagination> = ({
  page,
  pageCount,
  total,
  pageSize,
  onPageChange,
  siblingCount = 1,
  pageSizeOptions,
  onPageSizeChange,
  pageSizeLabel = "Rows per page",
  showRange = false,
  compact = "auto",
  disabled = false,
  "aria-label": ariaLabel = "Pagination",
  className,
}) => {
  const selectId = useId();
  const count = Math.max(
    1,
    pageCount ?? (total !== undefined && pageSize ? Math.ceil(total / pageSize) : 1)
  );
  const current = Math.min(Math.max(1, page), count);
  const items = getPaginationItems(current, count, siblingCount);

  const go = (next: number) => {
    const target = Math.min(Math.max(1, next), count);
    if (target !== current) onPageChange(target);
  };

  const rangeText =
    showRange && total !== undefined && pageSize
      ? total === 0
        ? "0 of 0"
        : `${((current - 1) * pageSize + 1).toLocaleString()}–${Math.min(
            current * pageSize,
            total
          ).toLocaleString()} of ${total.toLocaleString()}`
      : null;

  const showSizeSelect = !!pageSizeOptions?.length && !!onPageSizeChange;

  return (
    <nav
      aria-label={ariaLabel}
      className={cx(
        styles.pagination,
        compact === true && styles.compact,
        compact === "auto" && styles.auto,
        className
      )}
    >
      <div className={styles.inner}>
        {(rangeText || showSizeSelect) && (
          <div className={styles.meta}>
            {showSizeSelect && (
              <span className={styles.size}>
                <label htmlFor={selectId} className={styles.sizeLabel}>
                  {pageSizeLabel}
                </label>
                <span className={styles.selectWrap}>
                  <select
                    id={selectId}
                    className={styles.select}
                    value={pageSize}
                    disabled={disabled}
                    onChange={(e) => onPageSizeChange!(Number(e.target.value))}
                  >
                    {pageSizeOptions!.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <Icon name="chevronDown" size={14} className={styles.selectIcon} />
                </span>
              </span>
            )}
            {rangeText && <span className={styles.range}>{rangeText}</span>}
          </div>
        )}

        <ul className={styles.list}>
          <li>
            <button
              type="button"
              className={cx(styles.button, styles.step)}
              aria-label="Previous page"
              disabled={disabled || current <= 1}
              onClick={() => go(current - 1)}
            >
              <Icon name="chevronLeft" size={16} />
            </button>
          </li>
          {items.map((item) =>
            typeof item === "number" ? (
              <li key={item} className={styles.pageItem}>
                <button
                  type="button"
                  className={cx(styles.button, item === current && styles.current)}
                  aria-label={`Page ${item}`}
                  aria-current={item === current ? "page" : undefined}
                  disabled={disabled}
                  onClick={() => go(item)}
                >
                  {item}
                </button>
              </li>
            ) : (
              <li key={item} className={cx(styles.pageItem, styles.ellipsis)} aria-hidden="true">
                <Icon name="dotsHorizontal" size={16} />
              </li>
            )
          )}
          <li className={styles.compactLabel} aria-current="page">
            Page {current} of {count}
          </li>
          <li>
            <button
              type="button"
              className={cx(styles.button, styles.step)}
              aria-label="Next page"
              disabled={disabled || current >= count}
              onClick={() => go(current + 1)}
            >
              <Icon name="chevronRight" size={16} />
            </button>
          </li>
        </ul>
      </div>
    </nav>
  );
};

export default Pagination;
