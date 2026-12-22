import { ButtonHTMLAttributes, FC, memo, useLayoutEffect, useRef, useState } from "react";
import { cx } from "@utils/cx";
import styles from "./Button.module.scss";
import FluidContainer, { TypeFluidContainer } from "../fluid-container/FluidContainer";
import Spinner, { TypeSpinner } from "../spinner/Spinner";
import { TypeFlexDimension } from "@utils/interface";

export type TypeButton = {
  fullWidth?: boolean;
  containerProps?: TypeFluidContainer;
  shape?: "default" | "circle" | "round" | "chip";
  variant?: "solid" | "outlined" | "dashed" | "filled" | "text" | "link" | "icon";
  color?: "primary" | "default" | "success" | "danger" | "soft" | "transparent";
  loading?: boolean;
  spinnerProps?: TypeSpinner;
  keepWidth?: boolean;
} & ButtonHTMLAttributes<HTMLButtonElement> &
  TypeFlexDimension;

const Button: FC<TypeButton> = ({
  fullWidth,
  containerProps,
  children,
  shape = "default",
  variant = "solid",
  color = "primary",
  loading,
  spinnerProps,
  keepWidth = true,
  // Layout props are consumed here so they never reach the DOM <button>.
  dimensionX,
  dimensionY,
  ...props
}) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  // Width measured while not loading, so the spinner doesn't shrink the button.
  const [measuredWidth, setMeasuredWidth] = useState<number | undefined>(undefined);
  useLayoutEffect(() => {
    if (!keepWidth || loading || !buttonRef.current) return;
    const width = buttonRef.current.getBoundingClientRect().width;
    setMeasuredWidth((prev) => (prev === width ? prev : width));
  });

  const colors = {
    primary: styles.cPrimary,
    default: styles.cDefault,
    success: styles.cSuccess,
    danger: styles.cDanger,
    soft: styles.cSoft,
    transparent: styles.cTransparent,
  };

  const variants = {
    solid: styles.vSolid,
    outlined: styles.vOutlined,
    dashed: styles.vDashed,
    filled: styles.vFilled,
    text: styles.vText,
    link: styles.vLink,
    icon: styles.vIcon,
  };

  const shapes = {
    default: styles.sDefault,
    circle: styles.sCircle,
    round: styles.sRound,
    chip: styles.sChip,
  };

  const customStyle = {
    minWidth: keepWidth && loading ? measuredWidth : undefined,
    width:
      typeof dimensionX === "number" ? dimensionX : dimensionX === "fill" ? "100%" : undefined,
    height:
      typeof dimensionY === "number" ? dimensionY : dimensionY === "fill" ? "100%" : undefined,
    ...props.style,
  };

  const getSpinnerColor = () => {
    const isDefaultOrSoftColor = color === "default" || color === "soft";

    if (variant === "solid") {
      return isDefaultOrSoftColor ? "primary" : "default";
    }

    if (["outlined", "dashed", "filled", "text", "link", "icon"].includes(variant)) {
      return isDefaultOrSoftColor ? "primary" : color;
    }

    return "primary";
  };

  return (
    <button
      ref={buttonRef}
      {...props}
      aria-busy={loading || undefined}
      style={customStyle}
      className={cx(
        shapes[shape],
        variants[variant],
        colors[color],
        props.className,
        fullWidth && styles.fullWidth,
        styles.button
      )}
    >
      {loading ? (
        <Spinner size="small" color={getSpinnerColor()} {...spinnerProps} />
      ) : (
        <FluidContainer
          root={{
            // Plain-text labels stay on one line and end in an ellipsis when the button is too narrow.
            children:
              typeof children === "string" || typeof children === "number" ? (
                <span className={styles.label} title={String(children)}>
                  {children}
                </span>
              ) : (
                children
              ),
          }}
          className={styles.buttonContent}
          {...containerProps}
        />
      )}
    </button>
  );
};

export default memo(Button);
