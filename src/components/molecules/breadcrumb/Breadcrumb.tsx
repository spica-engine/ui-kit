import { CSSProperties, FC, MouseEvent, ReactNode } from "react";
import { cx } from "@utils/cx";
import { IconName } from "@utils/iconList";
import Icon from "@atoms/icon/Icon";
import DropdownMenu, { TypeMenuEntry } from "@molecules/dropdown-menu/DropdownMenu";
import styles from "./Breadcrumb.module.scss";

export type TypeBreadcrumbItem = {
  label: string;
  href?: string;
  /** Called on click (also when chosen from the collapsed menu, without an event). */
  onClick?: (event?: MouseEvent<HTMLElement>) => void;
  icon?: IconName;
};

export type TypeBreadcrumbLinkProps = {
  href: string;
  className: string;
  title: string;
  children: ReactNode;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  item: TypeBreadcrumbItem;
};

export type TypeBreadcrumb = {
  /** Path from the root to the current page; the last item is the current page. */
  items: TypeBreadcrumbItem[];
  /** Replaces the default chevron between items. */
  separator?: ReactNode;
  /**
   * Show at most this many items (min 2): the first item, a "…" button that opens a menu of
   * the hidden ones, and the last `maxItems - 1` items.
   */
  maxItems?: number;
  /** Render items with an `href` through your router's Link (spread the props onto it). */
  renderLink?: (props: TypeBreadcrumbLinkProps) => ReactNode;
  /**
   * Called when a hidden item with an `href` (and no `onClick`) is chosen from the collapsed
   * menu. Defaults to `window.location.assign(href)`.
   */
  onNavigate?: (item: TypeBreadcrumbItem) => void;
  /** Max width of a single item label before it is truncated (px or any CSS length). */
  itemMaxWidth?: number | string;
  /** Accessible name of the navigation landmark. */
  "aria-label"?: string;
  /** Accessible name of the "…" button. */
  collapsedLabel?: string;
  className?: string;
};

/** Shows where the current page sits in a hierarchy. */
const Breadcrumb: FC<TypeBreadcrumb> = ({
  items,
  separator,
  maxItems,
  renderLink,
  onNavigate,
  itemMaxWidth,
  "aria-label": ariaLabel = "Breadcrumb",
  collapsedLabel = "Show hidden path items",
  className,
}) => {
  const limit = maxItems !== undefined ? Math.max(2, Math.floor(maxItems)) : undefined;
  const collapse = limit !== undefined && items.length > limit;
  const tailCount = collapse ? limit - 1 : 0;
  const hidden = collapse ? items.slice(1, items.length - tailCount) : [];
  const visible: (TypeBreadcrumbItem | "collapsed")[] = collapse
    ? [items[0], "collapsed", ...items.slice(items.length - tailCount)]
    : items;

  const sep = (
    <span className={styles.separator} aria-hidden="true">
      {separator ?? <Icon name="chevronRight" size={12} className={styles.chevron} />}
    </span>
  );

  const menuItems: TypeMenuEntry[] = hidden.map((item) => ({
    label: item.label,
    textValue: item.label,
    icon: item.icon,
    onSelect: () => {
      if (item.onClick) item.onClick();
      else if (item.href) {
        if (onNavigate) onNavigate(item);
        else window.location.assign(item.href);
      }
    },
  }));

  const renderItem = (item: TypeBreadcrumbItem, current: boolean) => {
    const content = (
      <>
        {item.icon && <Icon name={item.icon} size={14} className={styles.icon} />}
        <span className={styles.label}>{item.label}</span>
      </>
    );

    if (current) {
      return (
        <span className={cx(styles.item, styles.current)} aria-current="page" title={item.label}>
          {content}
        </span>
      );
    }
    if (item.href) {
      const props: TypeBreadcrumbLinkProps = {
        href: item.href,
        className: cx(styles.item, styles.link),
        title: item.label,
        children: content,
        onClick: item.onClick ? (e) => item.onClick?.(e) : undefined,
        item,
      };
      if (renderLink) return renderLink(props);
      return (
        <a href={props.href} className={props.className} title={props.title} onClick={props.onClick}>
          {content}
        </a>
      );
    }
    if (item.onClick) {
      return (
        <button
          type="button"
          className={cx(styles.item, styles.link, styles.button)}
          title={item.label}
          onClick={(e) => item.onClick?.(e)}
        >
          {content}
        </button>
      );
    }
    return (
      <span className={styles.item} title={item.label}>
        {content}
      </span>
    );
  };

  return (
    <nav
      aria-label={ariaLabel}
      className={cx(styles.breadcrumb, className)}
      style={
        itemMaxWidth !== undefined
          ? ({
              "--breadcrumb-item-max":
                typeof itemMaxWidth === "number" ? `${itemMaxWidth}px` : itemMaxWidth,
            } as CSSProperties)
          : undefined
      }
    >
      <ol className={styles.list}>
        {visible.map((entry, index) => {
          const isLast = index === visible.length - 1;
          return (
            <li
              key={entry === "collapsed" ? "__collapsed" : `${index}-${entry.label}`}
              className={cx(styles.entry, isLast && styles.last)}
            >
              {index > 0 && sep}
              {entry === "collapsed" ? (
                <DropdownMenu items={menuItems} minWidth={160}>
                  <button
                    type="button"
                    className={cx(styles.item, styles.link, styles.button, styles.collapsed)}
                    aria-label={collapsedLabel}
                    title={hidden.map((h) => h.label).join(" / ")}
                  >
                    <Icon name="dotsHorizontal" size={14} />
                  </button>
                </DropdownMenu>
              ) : (
                renderItem(entry, isLast)
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumb;
