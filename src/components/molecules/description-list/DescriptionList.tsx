import { CSSProperties, FC, ReactNode, useState } from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import { useCopyToClipboard } from "@custom-hooks/useCopyToClipboard";
import styles from "./DescriptionList.module.scss";

export type TypeDescriptionItem = {
  label: ReactNode;
  value?: ReactNode;
  /** Secondary text shown under the value. */
  hint?: ReactNode;
  /** Show a copy button. Copies `copyValue`, or the value when it is a string or number. */
  copyable?: boolean;
  copyValue?: string;
  /** Stable key (defaults to the index). */
  id?: string;
};

export type TypeDescriptionList = {
  items: TypeDescriptionItem[];
  /**
   * `horizontal`: label beside value (stacks in narrow containers). `vertical`: label above
   * value. `grid`: vertical items in up to `columns` responsive columns.
   */
  layout?: "horizontal" | "vertical" | "grid";
  /** Maximum columns for the `grid` layout; fewer are used when the container is narrow. */
  columns?: number;
  /** Minimum width of a grid column (CSS length). */
  minColumnWidth?: string;
  /** Width of the label column in the horizontal layout (CSS length). */
  labelWidth?: string;
  /** Shown for empty values (undefined, null or ""). */
  emptyText?: ReactNode;
  /** Separator lines between rows (horizontal layout). */
  divided?: boolean;
  /** Accessible names of the copy button and its confirmation. */
  copyLabel?: (label: string) => string;
  copiedLabel?: (label: string) => string;
  className?: string;
  "aria-label"?: string;
};

const isEmpty = (value: ReactNode) => value === undefined || value === null || value === "";

const textOf = (node: ReactNode): string =>
  typeof node === "string" || typeof node === "number" ? String(node) : "";

/** Label/value pairs for detail pages (`<dl>`). */
const DescriptionList: FC<TypeDescriptionList> = ({
  items,
  layout = "horizontal",
  columns = 2,
  minColumnWidth = "180px",
  labelWidth,
  emptyText = "—",
  divided = layout === "horizontal",
  copyLabel = (label) => (label ? `Copy ${label}` : "Copy value"),
  copiedLabel = (label) => (label ? `${label} copied` : "Copied"),
  className,
  "aria-label": ariaLabel,
}) => {
  const { copy, copied, failed } = useCopyToClipboard();
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const style = {
    "--dl-columns": Math.max(1, Math.floor(columns)),
    "--dl-min-column": minColumnWidth,
    ...(labelWidth && { "--dl-label-width": labelWidth }),
  } as CSSProperties;

  const copiedItem = copiedIndex !== null ? items[copiedIndex] : undefined;
  const announcement =
    copied && copiedItem
      ? copiedLabel(textOf(copiedItem.label))
      : failed
        ? "Copy failed"
        : "";

  return (
    <div className={cx(styles.container, className)} style={style}>
      <dl
        aria-label={ariaLabel}
        className={cx(styles.list, styles[layout], divided && styles.divided)}
      >
        {items.map((item, index) => {
          const empty = isEmpty(item.value);
          const copyText = item.copyValue ?? textOf(item.value);
          const showCopy = item.copyable && !empty && copyText !== "";
          const labelText = textOf(item.label);
          const isCopied = copied && copiedIndex === index;
          return (
            <div key={item.id ?? index} className={styles.item}>
              <dt className={styles.term}>{item.label}</dt>
              <dd className={styles.details}>
                <div className={styles.valueRow}>
                  <div className={cx(styles.value, empty && styles.empty)}>
                    {empty ? emptyText : item.value}
                  </div>
                  {showCopy && (
                    <button
                      type="button"
                      className={cx(styles.copy, isCopied && styles.copied)}
                      aria-label={copyLabel(labelText)}
                      title={copyLabel(labelText)}
                      onClick={async () => {
                        setCopiedIndex(index);
                        await copy(copyText);
                      }}
                    >
                      <Icon name={isCopied ? "check" : "contentCopy"} size={13} />
                    </button>
                  )}
                </div>
                {item.hint && <div className={styles.hint}>{item.hint}</div>}
              </dd>
            </div>
          );
        })}
      </dl>
      <span className={styles.srOnly} role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
};

export default DescriptionList;
