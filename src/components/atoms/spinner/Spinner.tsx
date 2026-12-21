import React, { FC, memo, ReactNode } from "react";
import styles from "./Spinner.module.scss";
import FlexElement, { TypeFlexElement } from "../flex-element/FlexElement";
import { cx } from "@utils/cx";

export type TypeSpinner = {
  size?: "small" | "medium" | "large" | "xlarge";
  color?: "primary" | "default" | "success" | "danger" | "soft" | "transparent";
  speed?: "fast" | "normal" | "slow";
  spinnerClassName?: string;
  spinning?: boolean;
  children?: ReactNode;
  contentProps?: TypeFlexElement;
};

const Spinner: FC<TypeSpinner & TypeFlexElement> = ({
  size = "medium",
  color = "primary",
  speed = "normal",
  spinnerClassName = "",
  spinning = true,
  children,
  contentProps,
  "aria-label": ariaLabel = "Loading",
  ...props
}) => {
  return (
    <FlexElement {...props}>
      {spinning && (
        <div
          role="status"
          aria-label={ariaLabel}
          className={cx(
            spinnerClassName,
            styles.spinner,
            styles[color],
            styles[size],
            styles[speed],
            !!children && styles.absolute
          )}
        />
      )}
      {children && (
        <FlexElement
          {...contentProps}
          aria-busy={spinning || undefined}
          className={cx(contentProps?.className, styles.container, spinning && styles.overlay)}
        >
          {children}
        </FlexElement>
      )}
    </FlexElement>
  );
};

export default memo(Spinner);
