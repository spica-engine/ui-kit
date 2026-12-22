/**
 * Joins class names, skipping falsy values (undefined/null/false/""), so components never
 * render literal "undefined" / "false" classes.
 */
export const cx = (...classes: (string | false | null | undefined | 0)[]): string =>
  classes.filter(Boolean).join(" ");

export default cx;
