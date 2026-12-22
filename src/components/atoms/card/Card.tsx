import { CSSProperties, FC, HTMLAttributeAnchorTarget, MouseEvent, ReactNode } from "react";
import { cx } from "@utils/cx";
import styles from "./Card.module.scss";

export type TypeCard = {
  children?: ReactNode;
  /** Header title. When the card is clickable it becomes the text of the card's link/button. */
  title?: ReactNode;
  /** Secondary text under the title. */
  description?: ReactNode;
  /** Controls in the header's right side (stay clickable on a clickable card). */
  actions?: ReactNode;
  /** Replaces the built-in header (title/description/actions) entirely. */
  header?: ReactNode;
  footer?: ReactNode;
  padding?: "none" | "sm" | "md";
  /** Hover style. Implied by `onClick` / `href`. */
  interactive?: boolean;
  /**
   * Makes the whole card clickable. A real `<button>` (or `<a>` with `href`) stretches over
   * the card, so it is reachable by keyboard and named by the title.
   */
  onClick?: (event: MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => void;
  href?: string;
  target?: HTMLAttributeAnchorTarget;
  rel?: string;
  /** Accessible name of the card's link/button; required for clickable cards without a `title`. */
  actionLabel?: string;
  /** Semantic element for the card. */
  as?: "div" | "section" | "article" | "li" | "aside";
  /** Element used for the title. */
  titleAs?: "h2" | "h3" | "h4" | "h5" | "h6" | "p";
  className?: string;
  style?: CSSProperties;
  id?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
};

/** A bordered surface that groups related content. */
const Card: FC<TypeCard> = ({
  children,
  title,
  description,
  actions,
  header,
  footer,
  padding = "md",
  interactive = false,
  onClick,
  href,
  target,
  rel,
  actionLabel,
  as: As = "div",
  titleAs: Title = "h3",
  className,
  ...rest
}) => {
  const clickable = !!onClick || !!href;
  const overlayProps = {
    className: styles.overlay,
    "aria-label": actionLabel,
  };
  const renderOverlay = (content?: ReactNode) =>
    href ? (
      <a
        {...overlayProps}
        href={href}
        target={target}
        rel={rel ?? (target === "_blank" ? "noopener noreferrer" : undefined)}
        onClick={onClick}
      >
        {content}
      </a>
    ) : (
      <button {...overlayProps} type="button" onClick={onClick}>
        {content}
      </button>
    );

  const hasHeader = header !== undefined || title || description || actions;

  return (
    <As
      {...rest}
      className={cx(
        styles.card,
        styles[padding],
        (interactive || clickable) && styles.interactive,
        clickable && styles.clickable,
        className
      )}
    >
      {clickable && !title && renderOverlay()}
      {hasHeader && (
        <div className={styles.header}>
          {header ?? (
            <>
              {(title || description) && (
                <div className={styles.headText}>
                  {title && (
                    <Title className={styles.title}>
                      {clickable ? renderOverlay(title) : title}
                    </Title>
                  )}
                  {description && <p className={styles.description}>{description}</p>}
                </div>
              )}
              {actions && <div className={styles.actions}>{actions}</div>}
            </>
          )}
        </div>
      )}
      {children !== undefined && children !== null && <div className={styles.body}>{children}</div>}
      {footer && <div className={styles.footer}>{footer}</div>}
    </As>
  );
};

export default Card;
