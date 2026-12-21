import React, { FC, memo } from "react";
import FluidContainer, { TypeFluidContainer } from "../fluid-container/FluidContainer";
import styles from "./Chip.module.scss";
import Icon from "../icon/Icon";
import Button from "../button/Button";
import { IconName } from "@utils/iconList";
import { cx } from "@utils/cx";

export type TypeChip = {
  label?: string;
  variant?: "outlined" | "filled";
  icon?: IconName;
  onDelete?: () => void;
  suffixIcon?: IconName;
  suffixOnClick?: () => void;
  /** Accessible name of the delete button (default: `Remove <label>`). */
  deleteLabel?: string;
  /** Accessible name of the suffix icon button (default: the icon name). */
  suffixLabel?: string;
} & TypeFluidContainer;

const Chip: FC<TypeChip> = ({
  label,
  variant = "filled",
  icon,
  onDelete,
  suffixIcon,
  suffixOnClick,
  deleteLabel,
  suffixLabel,
  ...props
}) => {
  const buttonLabel = suffixIcon
    ? suffixLabel ?? suffixIcon
    : deleteLabel ?? (label ? `Remove ${label}` : "Remove");
  return (
    <FluidContainer
      dimensionX="hug"
      gap={8}
      prefix={{
        dimensionX: "hug",
        children: icon ? <Icon name={icon} /> : undefined,
        ...props.prefix,
      }}
      root={{
        children:
          typeof label === "string" ? (
            <span className={styles.label} title={label}>
              {label}
            </span>
          ) : (
            label
          ),
        ...props.root,
      }}
      suffix={
        (suffixIcon || onDelete) && {
          dimensionX: "hug",
          alignment: "center",
          children: (
            <Button
              className={styles.closeButton}
              shape="circle"
              color="transparent"
              type="button"
              aria-label={buttonLabel}
              onClick={suffixIcon ? suffixOnClick : onDelete}
            >
              <Icon name={suffixIcon || "close"} />
            </Button>
          ),
          ...props.suffix,
        }
      }
      {...props}
      className={cx(props.className, styles.chip, styles[variant], !onDelete && !suffixIcon && styles.noButton)}
    />
  );
};

export default memo(Chip);
