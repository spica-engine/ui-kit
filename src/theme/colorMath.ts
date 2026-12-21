/** Small colour helpers for theming (hex in, hex out). */

export const isHex = (value: unknown): value is string =>
  typeof value === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim());

export const normalizeHex = (hex: string): string => {
  const h = hex.trim().replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  return `#${full.toLowerCase()}`;
};

const toRgb = (hex: string): [number, number, number] => {
  const h = normalizeHex(hex).slice(1);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
};

const toHex = (rgb: number[]) =>
  `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;

/** "r, g, b" for the `--*-rgb` companion tokens used with rgba(). */
export const hexToRgbTriplet = (hex: string) => toRgb(hex).join(", ");

/** Mixes `a` toward `b` by `amount` (0 = a, 1 = b). */
export const mix = (a: string, b: string, amount: number): string => {
  const x = toRgb(a);
  const y = toRgb(b);
  return toHex(x.map((v, i) => v + (y[i] - v) * amount));
};

const luminance = (hex: string) => {
  const [r, g, b] = toRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG contrast ratio between two hex colours (1–21). */
export const contrastRatio = (a: string, b: string): number => {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

/**
 * Returns `color`, or the closest darker / lighter variant of it, that reaches `ratio`
 * against every background in `backgrounds`. Light backgrounds darken it; dark ones lighten it.
 */
export const ensureContrast = (color: string, backgrounds: string[], ratio = 4.5): string => {
  const base = normalizeHex(color);
  const ok = (c: string) => backgrounds.every((bg) => contrastRatio(c, bg) >= ratio);
  if (ok(base)) return base;
  const darkBg = backgrounds.reduce((s, bg) => s + luminance(bg), 0) / backgrounds.length < 0.4;
  const target = darkBg ? "#ffffff" : "#000000";
  for (let step = 1; step <= 20; step++) {
    const candidate = mix(base, target, step / 20);
    if (ok(candidate)) return candidate;
  }
  return target;
};
