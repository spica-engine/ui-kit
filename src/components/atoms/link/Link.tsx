import { ComponentProps, ElementType, ReactElement, ReactNode } from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import styles from "./Link.module.scss";

export type TypeLinkVariant = "default" | "subtle" | "inline";

/** Props handed to `render` (spread them onto your router's link). */
export type TypeLinkRenderProps = {
  className: string;
  href?: string;
  target?: string;
  rel?: string;
  children: ReactNode;
};

type TypeLinkOwnProps = {
  children: ReactNode;
  href?: string;
  /**
   * Opens in a new tab (`target="_blank" rel="noopener noreferrer"`), shows an external icon and
   * tells screen readers with visually hidden text.
   */
  external?: boolean;
  /**
   * `default`: accent text, underlined on hover/focus. `subtle`: secondary text, for secondary
   * navigation. `inline`: always underlined, for links inside running text.
   */
  variant?: TypeLinkVariant;
  /** Give visited links a distinct colour. */
  showVisited?: boolean;
  /** Visually hidden text after external links. */
  externalLabel?: string;
  /**
   * Escape hatch for router links: receives the computed props and returns the element.
   * `render={(props) => <RouterLink to="/settings" {...props} />}`
   */
  render?: (props: TypeLinkRenderProps) => ReactElement;
  className?: string;
};

export type TypeLink<C extends ElementType = "a"> = TypeLinkOwnProps & {
  /** Element or component to render instead of `<a>` (e.g. a router's Link). */
  as?: C;
} & Omit<ComponentProps<C>, keyof TypeLinkOwnProps | "as">;

/** A styled anchor. */
const Link = <C extends ElementType = "a">({
  children,
  href,
  external = false,
  variant = "default",
  showVisited = false,
  externalLabel = "(opens in a new tab)",
  render,
  as,
  className,
  ...rest
}: TypeLink<C>) => {
  const content = (
    <>
      <span className={styles.text}>{children}</span>
      {external && (
        <>
          <Icon name="external" size={12} className={styles.externalIcon} />
          <span className={styles.srOnly}>{` ${externalLabel}`}</span>
        </>
      )}
    </>
  );

  const computed: TypeLinkRenderProps = {
    className: cx(
      styles.link,
      styles[variant],
      showVisited && styles.visited,
      external && styles.external,
      className
    ),
    href,
    children: content,
    ...(external && { target: "_blank", rel: "noopener noreferrer" }),
  };

  if (render) return render(computed);

  const Component: ElementType = as ?? "a";
  return <Component {...rest} {...computed} />;
};

export default Link;
