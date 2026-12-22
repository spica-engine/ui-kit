export type TypeDensity = "comfortable" | "compact";

/**
 * Switches the whole UI between the default ("comfortable") and the compact spacing scale.
 * For one area only, put `data-density="compact"` on its container instead.
 */
export const setDensity = (density: TypeDensity, root: HTMLElement = document.documentElement) => {
  if (density === "compact") root.setAttribute("data-density", "compact");
  else root.removeAttribute("data-density");
};

export const getDensity = (root: HTMLElement = document.documentElement): TypeDensity =>
  root.getAttribute("data-density") === "compact" ? "compact" : "comfortable";
