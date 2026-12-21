import { FC, Fragment, HTMLAttributes, ReactNode } from "react";
import { cx } from "@utils/cx";
import styles from "./Kbd.module.scss";

export type TypeKbd = {
  /** A single key's content, e.g. `<Kbd>K</Kbd>`. Ignored when `keys` is set. */
  children?: ReactNode;
  /** A key combination; each key renders in its own `<kbd>`. */
  keys?: ReactNode[];
  /** Separator between `keys`: "+" (default) or none. */
  separator?: "plus" | "none";
  size?: "sm" | "md";
} & Omit<HTMLAttributes<HTMLElement>, "children">;

/** Keyboard key(s), e.g. for shortcut hints. */
const Kbd: FC<TypeKbd> = ({
  children,
  keys,
  separator = "plus",
  size = "md",
  className,
  ...props
}) => {
  if (!keys) {
    return (
      <kbd {...props} className={cx(styles.key, styles[size], className)}>
        {children}
      </kbd>
    );
  }

  // Nested <kbd> is the HTML way to express a key combination.
  return (
    <kbd {...props} className={cx(styles.combo, styles[size], className)}>
      {keys.map((key, index) => (
        <Fragment key={index}>
          {index > 0 && separator === "plus" && (
            <span className={styles.separator}>+</span>
          )}
          <kbd className={cx(styles.key, styles[size])}>{key}</kbd>
        </Fragment>
      ))}
    </kbd>
  );
};

export default Kbd;
