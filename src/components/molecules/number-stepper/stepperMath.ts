/** Number of digits after the decimal point (handles `1e-7` style too). */
export const countDecimals = (n: number): number => {
  if (!Number.isFinite(n) || Math.floor(n) === n) return 0;
  const [mantissa, exponent] = String(n).toLowerCase().split("e");
  const fraction = mantissa.split(".")[1]?.length ?? 0;
  return Math.max(0, fraction - Number(exponent ?? 0));
};

/** Rounds to `decimals` places without the 1.005 → 1.00 float surprise. */
export const roundTo = (n: number, decimals: number): number => {
  const result = Number(`${Math.round(Number(`${n}e${decimals}`))}e-${decimals}`);
  // Avoid "-0".
  return Object.is(result, -0) ? 0 : result;
};

/**
 * Reads a typed number, ignoring grouping separators, currency signs and unit suffixes
 * ("$1,234.50", "12 kg", "−3"). Returns null when the text holds no number.
 */
export const defaultParse = (text: string): number | null => {
  const cleaned = text.replace(/[−‒–]/g, "-").replace(/[^\d.\-]/g, "");
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(cleaned)) return null;
  return Number(cleaned);
};
