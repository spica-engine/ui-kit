import { FC, HTMLAttributes, ReactNode } from "react";
import { cx } from "@utils/cx";
import styles from "./ButtonGroup.module.scss";

export type TypeButtonGroup = {
  /** Usually `Button`s (a wrapper such as a menu trigger around a button also works). */
  children: ReactNode;
  /** Accessible name of the group. */
  "aria-label"?: string;
  orientation?: "horizontal" | "vertical";
  /** `true`: buttons share borders and inner corners are square. `false`: spaced apart. */
  attached?: boolean;
  /** Stretch to the parent's width (or height when vertical); buttons share the space. */
  fullWidth?: boolean;
} & Omit<HTMLAttributes<HTMLDivElement>, "children">;

/** Visually groups related buttons. */
const ButtonGroup: FC<TypeButtonGroup> = ({
  children,
  orientation = "horizontal",
  attached = true,
  fullWidth = false,
  className,
  ...props
}) => (
  <div
    role="group"
    {...props}
    data-orientation={orientation}
    className={cx(
      styles.group,
      styles[orientation],
      attached ? styles.attached : styles.spaced,
      fullWidth && styles.fullWidth,
      className
    )}
  >
    {children}
  </div>
);

export default ButtonGroup;
