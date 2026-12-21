/** A small LCS line diff (no dependencies). Fine for a few thousand lines. */

export type TypeDiffLineType = "equal" | "add" | "remove";

export type TypeDiffLine = {
  type: TypeDiffLineType;
  text: string;
  /** 1-based line number in `before` (equal/remove lines). */
  oldLine?: number;
  /** 1-based line number in `after` (equal/add lines). */
  newLine?: number;
};

export type TypeDiffOptions = {
  /**
   * Largest LCS table (changed lines before × changed lines after) to compute. Above it the
   * function returns `null`. Default 4,000,000 (e.g. 2000 × 2000 changed lines).
   */
  maxCells?: number;
};

export const DEFAULT_MAX_CELLS = 4_000_000;

/** Splits text into lines ("" is zero lines; a trailing newline does not add an empty line). */
export const splitLines = (text: string): string[] => {
  if (text === "") return [];
  const lines = text.split(/\r\n|\r|\n/);
  if (lines.length > 1 && lines[lines.length - 1] === "") lines.pop();
  return lines;
};

const sortKeysDeep = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(sortKeysDeep);
  if (value && typeof value === "object" && !(value instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(value).sort()) out[k] = sortKeysDeep((value as Record<string, unknown>)[k]);
    return out;
  }
  return value;
};

/** Strings stay as they are; anything else is pretty-printed as JSON. */
export const toDiffText = (value: unknown, sortKeys = false): string => {
  if (typeof value === "string") return value;
  if (value === undefined) return "";
  try {
    return JSON.stringify(sortKeys ? sortKeysDeep(value) : value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
};

/**
 * Line diff of `a` → `b` (strings are split into lines). Returns every line of both inputs in
 * order, removals before additions within a change. Returns `null` when the changed region is
 * larger than `maxCells`.
 */
export function diffLines(
  a: string | string[],
  b: string | string[],
  options: TypeDiffOptions = {}
): TypeDiffLine[] | null {
  const maxCells = options.maxCells ?? DEFAULT_MAX_CELLS;
  const A = typeof a === "string" ? splitLines(a) : a;
  const B = typeof b === "string" ? splitLines(b) : b;

  // Common prefix / suffix are cheap and usually most of the input.
  let start = 0;
  while (start < A.length && start < B.length && A[start] === B[start]) start++;
  let endA = A.length;
  let endB = B.length;
  while (endA > start && endB > start && A[endA - 1] === B[endB - 1]) {
    endA--;
    endB--;
  }

  const n = endA - start;
  const m = endB - start;
  if (n * m > maxCells) return null;

  const out: TypeDiffLine[] = [];
  let oldLine = 1;
  let newLine = 1;
  const equal = (text: string) => out.push({ type: "equal", text, oldLine: oldLine++, newLine: newLine++ });
  const remove = (text: string) => out.push({ type: "remove", text, oldLine: oldLine++ });
  const add = (text: string) => out.push({ type: "add", text, newLine: newLine++ });

  for (let i = 0; i < start; i++) equal(A[i]);

  if (n === 0 || m === 0) {
    for (let i = start; i < endA; i++) remove(A[i]);
    for (let j = start; j < endB; j++) add(B[j]);
  } else {
    // dp[i][j] = LCS length of A[start+i..endA) and B[start+j..endB).
    const w = m + 1;
    const dp = new Uint32Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i--) {
      const ai = A[start + i];
      for (let j = m - 1; j >= 0; j--) {
        dp[i * w + j] =
          ai === B[start + j]
            ? dp[(i + 1) * w + j + 1] + 1
            : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (A[start + i] === B[start + j]) {
        equal(A[start + i]);
        i++;
        j++;
      } else if (dp[(i + 1) * w + j] >= dp[i * w + j + 1]) {
        remove(A[start + i]);
        i++;
      } else {
        add(B[start + j]);
        j++;
      }
    }
    while (i < n) remove(A[start + i++]);
    while (j < m) add(B[start + j++]);
  }

  for (let i = endA; i < A.length; i++) equal(A[i]);
  return out;
}

export type TypeDiffStats = { added: number; removed: number; unchanged: number };

export const diffStats = (lines: TypeDiffLine[]): TypeDiffStats => {
  const s = { added: 0, removed: 0, unchanged: 0 };
  for (const l of lines) {
    if (l.type === "add") s.added++;
    else if (l.type === "remove") s.removed++;
    else s.unchanged++;
  }
  return s;
};

export type TypeDiffChunk =
  | { kind: "lines"; lines: TypeDiffLine[] }
  | { kind: "gap"; id: string; lines: TypeDiffLine[] };

/**
 * Groups a diff for display: runs of unchanged lines further than `context` lines from any
 * change become a "gap" (collapsed). Gaps shorter than 2 lines are not worth collapsing.
 */
export const collapseUnchanged = (lines: TypeDiffLine[], context: number): TypeDiffChunk[] => {
  const keep = new Array<boolean>(lines.length).fill(false);
  const ctx = Math.max(0, Math.floor(context));
  lines.forEach((l, i) => {
    if (l.type === "equal") return;
    for (let k = Math.max(0, i - ctx); k <= Math.min(lines.length - 1, i + ctx); k++) keep[k] = true;
  });
  const chunks: TypeDiffChunk[] = [];
  let i = 0;
  while (i < lines.length) {
    let j = i;
    const visible = keep[i] || lines[i].type !== "equal";
    while (j < lines.length && (keep[j] || lines[j].type !== "equal") === visible) j++;
    const run = lines.slice(i, j);
    const last = chunks[chunks.length - 1];
    if (visible || run.length < 2) {
      if (last?.kind === "lines") last.lines.push(...run);
      else chunks.push({ kind: "lines", lines: run });
    } else {
      chunks.push({ kind: "gap", id: `gap-${i}`, lines: run });
    }
    i = j;
  }
  return chunks;
};

export type TypeSplitRow = { left?: TypeDiffLine; right?: TypeDiffLine };

/** Pairs removed and added lines side by side for a split view. */
export const toSplitRows = (lines: TypeDiffLine[]): TypeSplitRow[] => {
  const rows: TypeSplitRow[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.type === "equal") {
      rows.push({ left: line, right: line });
      i++;
      continue;
    }
    const removed: TypeDiffLine[] = [];
    const added: TypeDiffLine[] = [];
    while (i < lines.length && lines[i].type === "remove") removed.push(lines[i++]);
    while (i < lines.length && lines[i].type === "add") added.push(lines[i++]);
    for (let k = 0; k < Math.max(removed.length, added.length); k++) {
      rows.push({ left: removed[k], right: added[k] });
    }
  }
  return rows;
};
