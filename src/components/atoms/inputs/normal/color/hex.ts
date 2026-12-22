const HEX6 = /^#?([0-9a-f]{6})$/i;
const HEX3 = /^#?([0-9a-f]{3})$/i;

/** Normalises "#abc" / "abc" / "#aabbcc" to "#aabbcc"; returns null when invalid. */
export const normalizeHex = (raw: string): string | null => {
  const value = raw.trim();
  const six = HEX6.exec(value);
  if (six) return `#${six[1].toLowerCase()}`;
  const three = HEX3.exec(value);
  if (three) {
    const [r, g, b] = three[1].toLowerCase().split("");
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return null;
};

/** `<input type="color">` only accepts "#rrggbb"; never pass "" (console warning). */
export const toColorInputValue = (value?: string | null, fallback = "#000000") =>
  (value && normalizeHex(value)) || fallback;
