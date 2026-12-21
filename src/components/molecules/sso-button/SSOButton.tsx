import FluidContainer, { TypeFluidContainer } from "@atoms/fluid-container/FluidContainer";
import Icon from "@atoms/icon/Icon";
import React, { FC, memo, useRef, useState } from "react";
import { IconName } from "@utils/iconList";
import styles from "./SSOButton.module.scss";
import Text from "@atoms/text/Text";
import { useOnClickOutside } from "@custom-hooks/useOnClickOutside";
import { cx } from "@utils/cx";

export type TypeSSOButton = {
  icon: IconName;
  label: string;
  onClick?: () => void;
} & TypeFluidContainer;

const SSOButton: FC<TypeSSOButton> = ({ icon, label, onClick, ...props }) => {
  const [isClicked, setIsClicked] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const handleClick = () => {
    setIsClicked(true);
    if (onClick) onClick();
  };

  useOnClickOutside({
    targetElements: [containerRef],
    onClickOutside: () => setIsClicked(false),
  });

  return (
    <FluidContainer
      ref={containerRef}
      // At least 200px, wider when the label needs it (it used to spill past a fixed 200px).
      dimensionX="hug"
      style={{ minWidth: 200 }}
      alignment="leftCenter"
      mode="fill"
      gap={10}
      prefix={{
        children: <Icon name={icon} size="sm" className={isClicked ? styles.active : ""} />,
      }}
      root={{
        children: (
          <Text className={`${styles.text} ${isClicked ? styles.active : ""}`}>{label}</Text>
        ),
        alignment: "leftCenter",
      }}
      suffix={{
        children: isClicked ? <Icon name="check" size="sm" className={styles.active} /> : undefined,
      }}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      aria-pressed={isClicked}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleClick();
        }
      }}
      {...props}
      className={cx(props.className, styles.ssoButton, isClicked && styles.clicked)}
    />
  );
};

export default memo(SSOButton);
