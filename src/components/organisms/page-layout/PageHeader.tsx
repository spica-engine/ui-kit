import { FC, HTMLAttributes, ReactNode } from "react";
import { cx } from "@utils/cx";
import styles from "./PageHeader.module.scss";

export type TypePageHeader = {
  title: ReactNode;
  description?: ReactNode;
  /** Slot above the title, e.g. a breadcrumb `<nav>`. */
  breadcrumbs?: ReactNode;
  /** Buttons on the right; they wrap under the title when space runs out. */
  actions?: ReactNode;
  /** Slot under the description (tabs, filters…). */
  children?: ReactNode;
  /** Heading level of the title (default 1). */
  headingLevel?: 1 | 2 | 3;
  /** Bottom border under the header. */
  divider?: boolean;
  className?: string;
} & Omit<HTMLAttributes<HTMLDivElement>, "title">;

/**
 * The top of a page: optional breadcrumbs, the title (an `h1` by default), a description and
 * actions. Renders a plain `div`, so it adds no landmark and can sit inside `<main>`.
 */
const PageHeader: FC<TypePageHeader> = ({
  title,
  description,
  breadcrumbs,
  actions,
  children,
  headingLevel = 1,
  divider = false,
  className,
  ...props
}) => {
  const Heading = `h${headingLevel}` as "h1" | "h2" | "h3";
  return (
    <div {...props} className={cx(styles.pageHeader, divider && styles.divider, className)}>
      {breadcrumbs && <div className={styles.breadcrumbs}>{breadcrumbs}</div>}
      <div className={styles.row}>
        <div className={styles.heading}>
          <Heading className={styles.title}>{title}</Heading>
          {description && <div className={styles.description}>{description}</div>}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
      {children && <div className={styles.extra}>{children}</div>}
    </div>
  );
};

export default PageHeader;
