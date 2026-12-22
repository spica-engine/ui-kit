import { memo, FC } from "react";
import FlexElement, { TypeFlexElement } from "../flex-element/FlexElement";
import { TypeDimension } from "@utils/interface";

export type TypeFluidContainer = {
  prefix?: TypeFlexElement;
  root?: TypeFlexElement;
  suffix?: TypeFlexElement;
  mode?: "hug" | "fill" | "middle";
} & TypeFlexElement;

const FluidContainer: FC<TypeFluidContainer> = ({
  prefix,
  root,
  suffix,
  mode = "hug",
  alignment,
  ...props
}) => {
  const getDimensionX = (element: TypeFlexElement | undefined, defaultMode: TypeDimension) =>
    element?.dimensionX || defaultMode;

  const prefixDimensionX = getDimensionX(prefix, "hug");
  const rootDimensionX = getDimensionX(root, mode === "fill" ? "fill" : "hug");
  const suffixDimensionX = getDimensionX(suffix, "hug");

  const containerAlignment = alignment || (mode === "middle" ? "center" : "leftCenter");

  // A hugging or fixed-width prefix/suffix (icon, button) does not shrink below its content;
  // the root and any "fill" slot shrink instead when space runs out.
  const renderFlexElement = (
    element: TypeFlexElement | undefined,
    dimensionX: TypeDimension,
    sideSlot = false
  ) =>
    element?.children ? (
      <FlexElement
        {...element}
        dimensionX={dimensionX}
        style={
          sideSlot && dimensionX !== "fill"
            ? // Never below its min-content (icons, buttons, fixed-width controls keep their size);
              // long text in a side slot can still wrap.
              { minWidth: "auto", ...element.style }
            : element.style
        }
      />
    ) : null;

  return (
    <FlexElement {...props} ref={props.ref} alignment={containerAlignment}>
      {renderFlexElement(prefix, prefixDimensionX, true)}
      {renderFlexElement(root, rootDimensionX)}
      {renderFlexElement(suffix, suffixDimensionX, true)}
    </FlexElement>
  );
};

export default memo(FluidContainer);
