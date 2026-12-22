import FluidContainer, { TypeFluidContainer } from "@atoms/fluid-container/FluidContainer";
import React, { FC, memo } from "react";
import { cx } from "@utils/cx";
import styles from "./ModalFooter.module.scss";

export type TypeModalFooter = {
  className?: string;
} & TypeFluidContainer;

const ModalFooter: FC<TypeModalFooter> = ({ className, prefix, root, suffix, ...props }) => {
  return (
    <FluidContainer
      className={cx(styles.modalFooter, className)}
      {...{ alignment: "leftCenter", dimensionX: "fill", dimensionY: "hug", ...props }}
      prefix={{
        children: prefix?.children,
        ...{ dimensionX: "hug", alignment: "leftCenter", ...prefix },
      }}
      root={{
        children: root?.children,
        ...{ dimensionX: "fill", alignment: "leftCenter", ...root },
      }}
      suffix={{
        children: suffix?.children,
        ...{ dimensionX: "hug", alignment: "rightCenter", ...suffix },
      }}
    />
  );
};

export default memo(ModalFooter);
