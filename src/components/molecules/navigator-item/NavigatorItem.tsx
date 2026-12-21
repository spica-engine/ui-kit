import FluidContainer, { TypeFluidContainer } from "@atoms/fluid-container/FluidContainer";
import Icon from "@atoms/icon/Icon";
import React, { FC, KeyboardEvent, MouseEvent, memo } from "react";
import styles from "./NavigatorItem.module.scss";
import { IconName } from "@utils/iconList";
import Text from "@atoms/text/Text";
import Button from "@atoms/button/Button";
import { cx } from "@utils/cx";

type SuffixIcon = {
  name: IconName;
  onClick?: () => void;
  /** Accessible name of the icon-only button. Defaults to a humanised icon name. */
  ariaLabel?: string;
};

export type TypeNavigatorItem = {
  label: string;
  prefixIcon?: IconName;
  suffixIcons?: SuffixIcon[];
  isActive?: boolean;
} & TypeFluidContainer;

const humanize = (name: string) =>
  name
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());

const NavigatorItem: FC<TypeNavigatorItem> = ({
  label,
  prefixIcon,
  suffixIcons = [],
  isActive,
  root,
  ...props
}) => {
  const interactive = !!props.onClick;
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      props.onClick?.(e as unknown as MouseEvent<HTMLDivElement>);
    }
  };

  return (
    <FluidContainer
      dimensionX={"fill"}
      dimensionY={36}
      mode="fill"
      prefix={
        prefixIcon && {
          children: <Icon name={prefixIcon} />,
        }
      }
      root={{
        // The label area is the keyboard-focusable target of the item (the suffix buttons
        // are siblings, so there is no nested interactive content).
        role: interactive ? "button" : undefined,
        tabIndex: interactive ? 0 : undefined,
        "aria-current": isActive ? "page" : undefined,
        onKeyDown: interactive ? handleKeyDown : undefined,
        ...root,
        children: root?.children ?? (
          <Text
            dimensionX={"fill"}
            className={styles.label}
            title={typeof label === "string" ? label : undefined}
          >
            {label}
          </Text>
        ),
      }}
      suffix={{
        children: suffixIcons.length > 0 && (
          <>
            {suffixIcons.map(({ name, onClick, ariaLabel }, index) => (
              <Button
                key={index}
                color="transparent"
                className={styles.suffixButton}
                onClick={onClick}
                aria-label={ariaLabel ?? humanize(name)}
                title={ariaLabel ?? humanize(name)}
              >
                <Icon name={name} />
              </Button>
            ))}
          </>
        ),
      }}
      {...props}
      className={cx(styles.navigatorItem, isActive && styles.active, props.className)}
    />
  );
};

export default memo(NavigatorItem);
