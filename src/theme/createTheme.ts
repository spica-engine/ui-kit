import {
  TypePaletteTonalOffset,
  TypePalette,
  TypeTheme,
  TypeBorderRadius,
  TypeSpacing,
} from "./types";
import { contrastRatio, ensureContrast, hexToRgbTriplet, isHex, mix, normalizeHex } from "./colorMath";

/**
 * Theming writes CSS custom properties (the tokens in styles/tokens.css) into one <style>
 * element with a light block and a dark block, so:
 *  - switching data-theme="dark" on <html> keeps working after a custom theme is applied;
 *  - only the values you customise override the defaults;
 *  - every component (they only read tokens) follows automatically.
 *
 * Brand colours are expanded into the shades components use (hover, dark, text-on-surface,
 * tints, text-on-accent), and text shades are adjusted until they reach WCAG AA (4.5:1).
 */

export let customTheme: Partial<TypeThemeInput> | null = null;

type TypeMode = "light" | "dark";

export type TypeThemeInput = Partial<TypeTheme> & {
  /** Light-mode palette overrides (takes precedence over `palette` in light mode). */
  light?: Partial<TypePalette>;
  /** Dark-mode palette overrides (takes precedence over `palette` in dark mode). */
  dark?: Partial<TypePalette>;
};

const STYLE_ID = "ui-kit-theme";

// Default token values (kept in sync with styles/tokens.css) used as contrast references
// and as the base for scaled spacing / radius / font sizes.
const SURFACES: Record<TypeMode, { surface: string; bg: string; surface2: string; text: string }> = {
  light: { surface: "#ffffff", bg: "#f0f0f0", surface2: "#f7f7f7", text: "#111827" },
  dark: { surface: "#13181f", bg: "#0d1017", surface2: "#191f28", text: "#e4e8f2" },
};

const SPACING = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 24, 32];
const RADII: Record<string, number> = { xs: 3, sm: 4, "md-sm": 5, md: 6, lg: 7, xl: 8, "2xl": 10, "3xl": 12 };
const FONT_SIZES: Record<string, number> = {
  "2xs": 9, xs: 10, sm: 11, "sm-plus": 11.5, base: 12, "base-plus": 12.5, button: 12, md: 13, lg: 14, xl: 20, "2xl": 22,
};

const warned = new Set<string>();
const warn = (message: string) => {
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(`[ui-kit theme] ${message}`);
};

type Vars = Record<string, string>;

/** Expands one mode's palette overrides into token values. Only customised keys are emitted. */
const paletteVars = (palette: Partial<TypePalette>, mode: TypeMode): Vars => {
  const vars: Vars = {};
  const ref = { ...SURFACES[mode] };
  const set = (token: string, value: string | undefined) => {
    if (!value) return;
    vars[token] = value;
    if (isHex(value)) vars[`${token}-rgb`] = hexToRgbTriplet(value);
  };

  // Surfaces first: they are the contrast references for everything else.
  if (palette.background && isHex(palette.background)) ref.bg = normalizeHex(palette.background);
  if (palette.menuBackground && isHex(palette.menuBackground)) ref.surface = normalizeHex(palette.menuBackground);
  if (palette.inputBackground && isHex(palette.inputBackground)) ref.surface2 = normalizeHex(palette.inputBackground);
  set("--color-bg", palette.background);
  set("--color-surface", palette.menuBackground);
  set("--color-surface-2", palette.inputBackground);
  set("--color-surface-3", palette.soft);
  set("--color-border", palette.border);
  if (palette.border && isHex(palette.border)) {
    set("--color-border-mid", mix(palette.border, mode === "light" ? "#000000" : "#ffffff", 0.08));
  }

  // Text. Secondary / muted / faint are derived from the primary text colour when it is set.
  if (palette.fontPrimary && isHex(palette.fontPrimary)) {
    const text = normalizeHex(palette.fontPrimary);
    ref.text = text;
    set("--color-text-primary", text);
    set("--color-text-secondary", ensureContrast(mix(text, ref.surface, 0.3), [ref.surface, ref.bg]));
    const muted = ensureContrast(mix(text, ref.surface, 0.42), [ref.surface, ref.bg, ref.surface2]);
    set("--color-text-muted", muted);
    set("--color-text-faint", muted);
  }
  if (palette.inputPlaceholder && isHex(palette.inputPlaceholder)) {
    const placeholder = normalizeHex(palette.inputPlaceholder);
    if (contrastRatio(placeholder, ref.surface2) < 4.5) {
      warn(`inputPlaceholder ${placeholder} has ${contrastRatio(placeholder, ref.surface2).toFixed(2)}:1 on the input background; adjusted to reach 4.5:1.`);
    }
    set("--color-text-muted", ensureContrast(placeholder, [ref.surface, ref.bg, ref.surface2]));
  }

  // Accent (brand) colour and its shades.
  if (palette.primary && isHex(palette.primary)) {
    const accent = normalizeHex(palette.primary);
    const toward = mode === "light" ? "#000000" : "#ffffff";
    set("--color-accent", accent);
    set("--color-accent-hover", palette.primaryLight ?? mix(accent, toward, mode === "light" ? 0.12 : 0.15));
    set("--color-accent-dark", palette.primaryDark ?? mix(accent, mode === "light" ? "#000000" : "#000000", 0.2));
    // Accent used as text (links, active tabs, focused labels) must read on the surfaces.
    set("--color-accent-text", ensureContrast(accent, [ref.surface, ref.bg]));
    // Text drawn on accent fills (primary buttons, selected chips).
    const onWhite = contrastRatio("#ffffff", accent);
    const onDark = contrastRatio("#111827", accent);
    if (palette.fontSecondary && isHex(palette.fontSecondary)) {
      set("--color-on-accent", palette.fontSecondary);
      if (contrastRatio(palette.fontSecondary, accent) < 4.5) {
        warn(`fontSecondary ${palette.fontSecondary} on primary ${accent} is ${contrastRatio(palette.fontSecondary, accent).toFixed(2)}:1 (needs 4.5:1).`);
      }
    } else {
      set("--color-on-accent", onWhite >= onDark ? "#ffffff" : "#111827");
    }
    if (Math.max(onWhite, onDark) < 4.5) {
      warn(`primary ${accent} reaches at most ${Math.max(onWhite, onDark).toFixed(2)}:1 with white or dark text; button labels will be hard to read.`);
    }
  }

  // Danger / success: a text shade (readable on surfaces) and a fill shade (white text on it).
  const status = (input: string | undefined, text: string, solid: string, solidHover: string) => {
    if (!input || !isHex(input)) return;
    const base = normalizeHex(input);
    set(text, ensureContrast(base, [ref.surface, ref.bg]));
    const fill = ensureContrast(base, ["#ffffff"]);
    set(solid, fill);
    set(solidHover, mix(fill, "#000000", 0.12));
  };
  status(palette.danger, "--color-red", "--color-red-solid", "--color-red-solid-hover");
  status(palette.success, "--color-green", "--color-green-solid", "--color-green-solid-hover");
  if (palette.dangerLight) set("--color-red-light", palette.dangerLight);
  if (palette.successLight) set("--color-green-light", palette.successLight);

  return vars;
};

/** Spacing / radius / font-size scales and the font family (mode independent). */
const scaleVars = (theme: TypeThemeInput): Vars => {
  const vars: Vars = {};
  const px = (n: number) => `${Math.round(n * 2) / 2}px`;

  const spacingBase = theme.padding?.base ?? theme.gap?.base;
  if (typeof spacingBase === "number" && spacingBase > 0) {
    const k = spacingBase / 10; // 10px is the default base (--spacing-9).
    SPACING.forEach((v, i) => (vars[`--spacing-${i + 1}`] = px(v * k)));
  }
  const radiusBase = theme.borderRadius?.base ?? theme.borderRadius?.md;
  if (typeof radiusBase === "number" && radiusBase >= 0) {
    const k = radiusBase / 6; // --radius-md
    Object.entries(RADII).forEach(([name, v]) => (vars[`--radius-${name}`] = px(v * k)));
  }
  if (typeof theme.fontSize === "number" && theme.fontSize > 0) {
    const k = theme.fontSize / 14; // --font-size-lg is the body size
    Object.entries(FONT_SIZES).forEach(([name, v]) => (vars[`--font-size-${name}`] = px(v * k)));
  }
  if (theme.fontFamily) vars["--font-sans"] = theme.fontFamily;
  return vars;
};

const block = (selector: string, vars: Vars) =>
  Object.keys(vars).length
    ? `${selector} {\n${Object.entries(vars)
        .map(([k, v]) => `  ${k}: ${v};`)
        .join("\n")}\n}\n`
    : "";

/**
 * The token values a theme produces, without applying them. Spread them onto a container's
 * `style` to theme only that part of the page: `<div style={getThemeVariables(t, "light")}>`.
 */
export const getThemeVariables = (theme: TypeThemeInput, mode: TypeMode = "light"): Vars => {
  const { mode: paletteMode = "light", tonalOffset: _t, ...palette } = theme.palette ?? {};
  const merged = { ...(paletteMode === mode ? palette : {}), ...theme[mode] };
  return { ...scaleVars(theme), ...paletteVars(merged, mode) };
};

/** Removes a theme applied with createTheme (the default tokens apply again). */
export const resetTheme = () => {
  document.getElementById(STYLE_ID)?.remove();
  customTheme = null;
};

/**
 * Applies a theme to the whole document.
 *
 *   createTheme({ palette: { mode: "dark" } })            // switch mode only
 *   createTheme({ palette: { primary: "#0f766e" } })      // brand colour (light mode)
 *   createTheme({ light: { primary: "#0f766e" }, dark: { primary: "#2dd4bf" } })
 *   createTheme({ padding: { base: 8 }, borderRadius: { base: 4 }, fontSize: 15 })
 *
 * `palette` applies to the mode in `palette.mode` (light when unset); `light` / `dark` set
 * each mode explicitly.
 */
export const createTheme = (theme: TypeThemeInput): TypeTheme => {
  const root = document.documentElement;
  const mode = theme.palette?.mode;
  if (mode === "dark") root.setAttribute("data-theme", "dark");
  else if (mode === "light") root.removeAttribute("data-theme");

  const result: TypeTheme = {
    palette: { ...theme.palette },
    padding: { ...theme.padding },
    gap: { ...theme.gap },
    borderRadius: { ...(theme.borderRadius as Partial<TypeBorderRadius>) },
    fontSize: theme.fontSize as number,
    fontFamily: theme.fontFamily as string,
  };

  // Older versions wrote every token inline on <html>; clear those so they can't pin a mode.
  for (const name of Array.from(root.style)) if (name.startsWith("--")) root.style.removeProperty(name);

  // `createTheme({ palette: { mode } })` only switches the mode and keeps any custom theme.
  const { mode: _mode, tonalOffset: _offset, ...paletteRest } = theme.palette ?? {};
  const customises =
    Object.keys(paletteRest).length > 0 ||
    !!theme.light ||
    !!theme.dark ||
    theme.padding?.base !== undefined ||
    theme.gap?.base !== undefined ||
    theme.borderRadius?.base !== undefined ||
    theme.borderRadius?.md !== undefined ||
    theme.fontSize !== undefined ||
    !!theme.fontFamily;
  if (!customises) return result;
  customTheme = JSON.parse(JSON.stringify(theme));

  const paletteMode: TypeMode = mode ?? "light";
  const lightPalette = { ...(paletteMode === "light" ? paletteRest : {}), ...theme.light };
  const darkPalette = { ...(paletteMode === "dark" ? paletteRest : {}), ...theme.dark };

  const css =
    block(":root", { ...scaleVars(theme), ...paletteVars(lightPalette, "light") }) +
    block(':root[data-theme="dark"]', paletteVars(darkPalette, "dark"));

  let el = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!css) {
    el?.remove();
  } else {
    if (!el) {
      el = document.createElement("style");
      el.id = STYLE_ID;
      document.head.appendChild(el);
    }
    el.textContent = css;
  }

  return result;
};

// Kept for callers of the old API.
export type { TypePaletteTonalOffset, TypeSpacing };
