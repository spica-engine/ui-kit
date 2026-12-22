import FluidContainer, { TypeFluidContainer } from "@atoms/fluid-container/FluidContainer";
import React, { FC, memo, useContext, useEffect } from "react";
import styles from "./ModalHeader.module.scss";
import { cx } from "@utils/cx";
import { ModalContext } from "../ModalContext";

export type TypeModalHeader = {
  className?: string;
} & TypeFluidContainer;

const ModalHeader: FC<TypeModalHeader> = ({ className, prefix, root, ...props }) => {
  const { titleId, registerTitle } = useContext(ModalContext);
  useEffect(() => {
    registerTitle?.();
  }, [registerTitle]);
  return (
    <FluidContainer
      // The header labels the surrounding dialog (aria-labelledby).
      id={titleId}
      className={cx(styles.modalHeader, className)}
      {...{ alignment: "leftCenter", dimensionX: "fill", dimensionY: 36, ...props }}
      prefix={{
        children: prefix?.children,
        ...{ dimensionX: "hug", alignment: "leftCenter", ...prefix },
      }}
      root={{
        children: root?.children,
        ...{ dimensionX: "fill", alignment: "leftCenter", ...root },
      }}
    />
  );
};

export default memo(ModalHeader);
