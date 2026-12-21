import { FC, Fragment, ReactNode, useMemo, useState } from "react";
import { cx } from "@utils/cx";
import {
  TypeDiffChunk,
  TypeDiffLine,
  collapseUnchanged,
  diffLines,
  diffStats,
  splitLines,
  toDiffText,
  toSplitRows,
} from "./diff";
import styles from "./DiffViewer.module.scss";

export type TypeDiffMode = "unified" | "split";

export type TypeDiffViewer = {
  /** Old value: a string (diffed by line) or any JSON value (pretty-printed first). */
  before: unknown;
  /** New value: a string or any JSON value. */
  after: unknown;
  /** Controlled view mode. */
  mode?: TypeDiffMode;
  /** Initial view mode when uncontrolled. */
  defaultMode?: TypeDiffMode;
  onModeChange?: (mode: TypeDiffMode) => void;
  /** Show the summary and unified/split toggle above the diff. */
  toolbar?: boolean;
  /** Collapse unchanged runs, keeping this many lines around each change. Omit to show all. */
  contextLines?: number;
  /** Sort object keys before diffing JSON values, so key order is ignored. */
  sortKeys?: boolean;
  beforeLabel?: string;
  afterLabel?: string;
  /** Accessible name (table caption). */
  label?: string;
  /** Largest LCS table to compute (changed lines × changed lines). */
  maxCells?: number;
  className?: string;
};

const Sign: FC<{ line?: TypeDiffLine }> = ({ line }) => {
  if (!line) return null;
  if (line.type === "add")
    return (
      <>
        <span className={styles.sign} aria-hidden="true">
          +
        </span>
        <span className={styles.srOnly}>added </span>
      </>
    );
  if (line.type === "remove")
    return (
      <>
        <span className={styles.sign} aria-hidden="true">
          -
        </span>
        <span className={styles.srOnly}>removed </span>
      </>
    );
  return (
    <span className={styles.sign} aria-hidden="true">
      {" "}
    </span>
  );
};

const Code: FC<{ line?: TypeDiffLine }> = ({ line }) => (
  <>
    <Sign line={line} />
    <span className={styles.text}>{line?.text}</span>
  </>
);

/** Shows what changed between two strings or JSON values, unified or side by side. */
const DiffViewer: FC<TypeDiffViewer> = ({
  before,
  after,
  mode: modeProp,
  defaultMode = "unified",
  onModeChange,
  toolbar = true,
  contextLines,
  sortKeys = false,
  beforeLabel = "Before",
  afterLabel = "After",
  label = "Changes",
  maxCells,
  className,
}) => {
  const [innerMode, setInnerMode] = useState<TypeDiffMode>(defaultMode);
  const mode = modeProp ?? innerMode;
  const [openGaps, setOpenGaps] = useState<Set<string>>(() => new Set());

  const beforeText = useMemo(() => toDiffText(before, sortKeys), [before, sortKeys]);
  const afterText = useMemo(() => toDiffText(after, sortKeys), [after, sortKeys]);
  const lines = useMemo(
    () => diffLines(beforeText, afterText, { maxCells }),
    [beforeText, afterText, maxCells]
  );
  const stats = useMemo(() => (lines ? diffStats(lines) : null), [lines]);
  const chunks = useMemo<TypeDiffChunk[]>(() => {
    if (!lines) return [];
    if (contextLines === undefined) return [{ kind: "lines", lines }];
    return collapseUnchanged(lines, contextLines);
  }, [lines, contextLines]);

  const setMode = (m: TypeDiffMode) => {
    if (modeProp === undefined) setInnerMode(m);
    onModeChange?.(m);
  };

  const identical = !!stats && stats.added === 0 && stats.removed === 0;
  const colSpan = mode === "split" ? 4 : 3;

  const renderGap = (gap: Extract<TypeDiffChunk, { kind: "gap" }>) => (
    <tr key={gap.id} className={styles.gapRow}>
      <td colSpan={colSpan}>
        <button
          type="button"
          className={styles.gapButton}
          onClick={() => setOpenGaps((s) => new Set(s).add(gap.id))}
        >
          <span aria-hidden="true">⋯ </span>
          <span className={styles.srOnly}>Show </span>
          {gap.lines.length} unchanged {gap.lines.length === 1 ? "line" : "lines"}
        </button>
      </td>
    </tr>
  );

  const unifiedRows = (ls: TypeDiffLine[], keyPrefix: string) =>
    ls.map((line, i) => (
      <tr key={`${keyPrefix}-${i}`} className={styles[line.type]}>
        <td className={styles.num}>{line.oldLine ?? ""}</td>
        <td className={styles.num}>{line.newLine ?? ""}</td>
        <td className={styles.code}>
          <Code line={line} />
        </td>
      </tr>
    ));

  const splitRows = (ls: TypeDiffLine[], keyPrefix: string) =>
    toSplitRows(ls).map((row, i) => (
      <tr key={`${keyPrefix}-${i}`}>
        <td className={cx(styles.num, row.left ? styles[row.left.type] : styles.empty)}>
          {row.left?.oldLine ?? ""}
        </td>
        <td className={cx(styles.code, row.left ? styles[row.left.type] : styles.empty)}>
          <Code line={row.left} />
        </td>
        <td className={cx(styles.num, styles.splitStart, row.right ? styles[row.right.type] : styles.empty)}>
          {row.right?.newLine ?? ""}
        </td>
        <td className={cx(styles.code, row.right ? styles[row.right.type] : styles.empty)}>
          <Code line={row.right} />
        </td>
      </tr>
    ));

  let body: ReactNode;
  if (!lines) {
    const total = splitLines(beforeText).length + splitLines(afterText).length;
    body = (
      <p className={styles.message} role="status">
        These inputs are too large to compare here ({total.toLocaleString()} lines).
      </p>
    );
  } else if (identical) {
    body = (
      <p className={styles.message} role="status">
        No differences.
      </p>
    );
  } else {
    const renderLines = mode === "split" ? splitRows : unifiedRows;
    body = (
      <div className={styles.scroll}>
        <table className={cx(styles.table, mode === "split" && styles.split)}>
          <caption className={styles.srOnly}>{label}</caption>
          <colgroup>
            {mode === "split" ? (
              <>
                <col className={styles.numCol} />
                <col />
                <col className={styles.numCol} />
                <col />
              </>
            ) : (
              <>
                <col className={styles.numCol} />
                <col className={styles.numCol} />
                <col />
              </>
            )}
          </colgroup>
          <thead className={mode === "split" ? styles.head : styles.srOnly}>
            {mode === "split" ? (
              <tr>
                <th scope="colgroup" colSpan={2}>
                  {beforeLabel}
                </th>
                <th scope="colgroup" colSpan={2}>
                  {afterLabel}
                </th>
              </tr>
            ) : (
              <tr>
                <th scope="col">{beforeLabel} line</th>
                <th scope="col">{afterLabel} line</th>
                <th scope="col">Content</th>
              </tr>
            )}
          </thead>
          <tbody>
            {chunks.map((chunk, ci) => {
              if (chunk.kind === "gap" && !openGaps.has(chunk.id)) return renderGap(chunk);
              return <Fragment key={chunk.kind === "gap" ? chunk.id : `c${ci}`}>{renderLines(chunk.lines, `c${ci}`)}</Fragment>;
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className={cx(styles.viewer, className)}>
      {toolbar && (
        <div className={styles.toolbar}>
          {stats && !identical && (
            <span className={styles.stats}>
              <span className={styles.statAdd}>
                +{stats.added}
                <span className={styles.srOnly}> added</span>
              </span>
              <span className={styles.statRemove}>
                −{stats.removed}
                <span className={styles.srOnly}> removed</span>
              </span>
            </span>
          )}
          <div className={styles.modes} role="group" aria-label="Diff view">
            {(["unified", "split"] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                className={cx(styles.modeButton, mode === m && styles.on)}
                title={m === "unified" ? "Unified" : "Split"}
                onClick={() => setMode(m)}
              >
                <span className={styles.buttonLabel}>{m === "unified" ? "Unified" : "Split"}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {body}
    </div>
  );
};

export default DiffViewer;
