import { FC, HTMLAttributes, ReactNode } from "react";
import { cx } from "@utils/cx";
import { IconName } from "@utils/iconList";
import Icon from "@atoms/icon/Icon";
import styles from "./EmptyState.module.scss";

export type TypeEmptyState = {
  title: ReactNode;
  description?: ReactNode;
  /** Icon shown in a soft circle above the title. Ignored when `illustration` is set. */
  icon?: IconName;
  /** Custom artwork (an image or SVG) shown instead of the icon. Treated as decorative. */
  illustration?: ReactNode;
  /** Buttons or links, e.g. a primary "Create" action. */
  actions?: ReactNode;
  size?: "sm" | "md";
  /** Element used for the title, to fit the page's heading outline. */
  titleAs?: "h2" | "h3" | "h4" | "h5" | "h6" | "p";
} & Omit<HTMLAttributes<HTMLDivElement>, "title">;

/** A centered placeholder for lists, tables or pages that have nothing to show yet. */
const EmptyState: FC<TypeEmptyState> = ({
  title,
  description,
  icon,
  illustration,
  actions,
  size = "md",
  titleAs: Title = "h3",
  className,
  ...props
}) => (
  <div {...props} className={cx(styles.empty, styles[size], className)}>
    {illustration ? (
      <div className={styles.illustration} aria-hidden="true">
        {illustration}
      </div>
    ) : (
      icon && (
        <span className={styles.icon} aria-hidden="true">
          <Icon name={icon} size={size === "sm" ? 18 : 24} />
        </span>
      )
    )}
    <Title className={styles.title}>{title}</Title>
    {description && <p className={styles.description}>{description}</p>}
    {actions && <div className={styles.actions}>{actions}</div>}
  </div>
);

export default EmptyState;
