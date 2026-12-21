/** Pure helpers for JsonViewer: paths, type detection and value formatting. */

export type TypeJsonPath = (string | number)[];

export type TypeJsonKind =
  | "object"
  | "array"
  | "string"
  | "number"
  | "boolean"
  | "null"
  | "undefined"
  | "other";

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

/** `$.users[0].name`, `$["first name"]` — a JSONPath-style address of a node. */
export const formatJsonPath = (path: TypeJsonPath): string => {
  let out = "$";
  for (const seg of path) {
    if (typeof seg === "number") out += `[${seg}]`;
    else if (IDENTIFIER.test(seg)) out += `.${seg}`;
    else out += `[${JSON.stringify(seg)}]`;
  }
  return out;
};

export const jsonKind = (value: unknown): TypeJsonKind => {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  switch (typeof value) {
    case "string":
      return "string";
    case "number":
    case "bigint":
      return "number";
    case "boolean":
      return "boolean";
    case "undefined":
      return "undefined";
    case "object":
      return value instanceof Date ? "other" : "object";
    default:
      return "other";
  }
};

export const isJsonContainer = (value: unknown): value is object => {
  const kind = jsonKind(value);
  return kind === "object" || kind === "array";
};

/** Number of direct children of an object/array (0 for primitives). */
export const childCount = (value: unknown): number => {
  if (Array.isArray(value)) return value.length;
  if (isJsonContainer(value)) return Object.keys(value).length;
  return 0;
};

/** Children `[key, value]` in display order, `from` (inclusive) to `to` (exclusive). */
export const childEntries = (value: object, from: number, to: number): [string | number, unknown][] => {
  if (Array.isArray(value)) return value.slice(from, to).map((v, i) => [from + i, v]);
  return Object.keys(value)
    .slice(from, to)
    .map((k) => [k, (value as Record<string, unknown>)[k]]);
};

/** `3 keys`, `1 item`. */
export const countLabel = (value: unknown): string => {
  const n = childCount(value);
  return Array.isArray(value) ? `${n} ${n === 1 ? "item" : "items"}` : `${n} ${n === 1 ? "key" : "keys"}`;
};

/** How a primitive is displayed: strings quoted/escaped like JSON. */
export const formatPrimitive = (value: unknown): string => {
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "bigint") return `${value}n`;
  if (value === undefined) return "undefined";
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "Invalid Date" : value.toISOString();
  if (typeof value === "function") return "ƒ()";
  if (typeof value === "symbol") return value.toString();
  return String(value);
};

/** The text copied by "Copy value": raw strings, pretty JSON for everything else. */
export const valueToClipboardText = (value: unknown): string => {
  if (typeof value === "string") return value;
  if (!isJsonContainer(value)) return formatPrimitive(value);
  try {
    return JSON.stringify(value, (_k, v) => (typeof v === "bigint" ? v.toString() : v), 2);
  } catch {
    return String(value);
  }
};

/**
 * Searches keys and primitive values (case-insensitive). Returns the number of matches and the
 * path ids of every ancestor of a match, so those nodes can be expanded.
 */
export const searchJson = (
  root: unknown,
  query: string,
  pathId: (path: TypeJsonPath) => string
): { count: number; ancestors: Set<string> } => {
  const ancestors = new Set<string>();
  const q = query.trim().toLowerCase();
  let count = 0;
  if (!q) return { count, ancestors };
  const seen = new WeakSet<object>();
  const walk = (value: unknown, path: TypeJsonPath, key: string | number | undefined): boolean => {
    let hit = false;
    if (typeof key === "string" && key.toLowerCase().includes(q)) {
      count++;
      hit = true;
    }
    if (isJsonContainer(value)) {
      if (seen.has(value)) return hit;
      seen.add(value);
      let childHit = false;
      for (const [k, v] of childEntries(value, 0, childCount(value))) {
        if (walk(v, [...path, k], k)) childHit = true;
      }
      if (childHit) ancestors.add(pathId(path));
      return hit || childHit;
    }
    if (formatPrimitive(value).toLowerCase().includes(q)) {
      count++;
      hit = true;
    }
    return hit;
  };
  walk(root, [], undefined);
  return { count, ancestors };
};
