import { useMemo } from "react";
import { TypeFlexContainer, TypeFlexDimension } from "../utils/interface";

export function useFlexStyles<T extends Partial<TypeFlexContainer & TypeFlexDimension>>(
  options = {
    alignment: "center",
    direction: "horizontal",
    dimensionX: "hug",
    dimensionY: "hug",
    gap: 5,
  } as T
) {
  return useMemo(() => {
    const { alignment, direction, dimensionX, dimensionY, gap } = options;

    const classes = [
      "flexElement",
      alignment ? alignment : "",
      direction && direction === "vertical" ? "vertical" : "horizontal",
      direction && direction === "wrap" ? "wrap" : "noWrap",
      typeof dimensionX === "number" ? "" : dimensionX && `dimensionX${dimensionX}`,
      typeof dimensionY === "number" ? "" : dimensionY && `dimensionY${dimensionY}`,
    ]
      .filter(Boolean)
      .join(" ")
      .trim();

    // Only set keys that have a value: `width: undefined` would otherwise wipe a width
    // passed through the `style` prop (inline styles are spread after `style`).
    const inlineStyles: { gap?: string; width?: string; height?: string } = {};
    if (gap !== undefined) inlineStyles.gap = `${gap}px`;
    if (typeof dimensionX === "number") inlineStyles.width = `${dimensionX}px`;
    if (typeof dimensionY === "number") inlineStyles.height = `${dimensionY}px`;

    return { classes, inlineStyles };
  }, [options]);
}
