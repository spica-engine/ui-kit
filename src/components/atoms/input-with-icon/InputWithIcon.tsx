import { FC, memo } from "react";
import FluidContainer, { TypeFluidContainer } from "../fluid-container/FluidContainer";
import styles from "./InputWithIcon.module.scss";
import Input, { TypeInput } from "../input/Input";
import { cx } from "@utils/cx";

export type TypeInputWithIcon = {
  inputProps?: TypeInput;
} & TypeFluidContainer;

const InputWithIcon: FC<TypeInputWithIcon> = ({ className, inputProps, root, ...props }) => {
  return (
    <FluidContainer
      {...props}
      ref={props.ref}
      className={cx(styles.container, className, inputProps?.disabled && styles.disabled)}
      root={{
        dimensionX: "fill",
        alignment: "leftCenter",
        ...root,
        // The input is always rendered; consumer `root` props customise the wrapper only.
        children: (
          <>
            <Input {...inputProps} className={cx(inputProps?.className, styles.input)} />
            {root?.children}
          </>
        ),
      }}
    />
  );
};

export default memo(InputWithIcon);
