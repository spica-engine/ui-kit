import React, { FC } from "react";
import styles from "./Backdrop.module.scss";
import { cx } from "@utils/cx";

export type TypeBackdrop = {
  className?: string;
  children?: React.ReactNode;
  showBackdrop?: boolean;
} & React.HTMLAttributes<HTMLDivElement>;

const Backdrop: FC<TypeBackdrop> = ({ className, children, showBackdrop = true, ...props }) => {
  return (
    <div
      // A click on the backdrop counts as an outside click for the surrounding Portal layer.
      data-portal-outside=""
      {...props}
      className={cx(styles.container, className, showBackdrop && styles.showBackdrop)}
    >
      {children}
    </div>
  );
};

export default Backdrop;
