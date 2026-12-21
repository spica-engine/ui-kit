import { FC, KeyboardEvent, MouseEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import SearchInput from "@molecules/search-input/SearchInput";
import useCopyToClipboard from "@custom-hooks/useCopyToClipboard";
import {
  TypeJsonPath,
  childCount,
  childEntries,
  countLabel,
  formatJsonPath,
  formatPrimitive,
  isJsonContainer,
  jsonKind,
  searchJson,
  valueToClipboardText,
} from "./jsonTree";
import styles from "./JsonViewer.module.scss";

export type TypeJsonViewer = {
  /** Any JSON-like value. */
  value: unknown;
  /** Accessible name of the tree. */
  label?: string;
  /** Optional name shown on the root node. */
  rootName?: string;
  /** How many levels start expanded (1 = only the root). */
  defaultExpandDepth?: number;
  /** Children shown per object/array before a "Show N more" row. */
  pageSize?: number;
  /** Show copy value / copy path buttons. */
  copyable?: boolean;
  /** Show a search box that highlights matching keys and values. */
  searchable?: boolean;
  /** Highlight this text (controlled search; hides nothing). */
  search?: string;
  /** Show the toolbar (expand/collapse all, copy, search). */
  toolbar?: boolean;
  /** Max height of the tree in px; it scrolls beyond that. */
  maxHeight?: number;
  className?: string;
};

type NodeRow = {
  kind: "node";
  id: string;
  path: TypeJsonPath;
  name?: string | number;
  value: unknown;
  level: number;
  parentId?: string;
  expandable: boolean;
  expanded: boolean;
  circular: boolean;
};

type MoreRow = {
  kind: "more";
  id: string;
  parentId: string;
  level: number;
  shown: number;
  remaining: number;
};

type Row = NodeRow | MoreRow;

type ExpandMode = "depth" | "all" | "none";

const pathId = (path: TypeJsonPath) => JSON.stringify(path);

const highlight = (text: string, query: string): ReactNode => {
  const q = query.trim().toLowerCase();
  if (!q) return text;
  const lower = text.toLowerCase();
  const parts: ReactNode[] = [];
  let i = 0;
  let hit = lower.indexOf(q);
  while (hit >= 0) {
    if (hit > i) parts.push(text.slice(i, hit));
    parts.push(<mark key={hit}>{text.slice(hit, hit + q.length)}</mark>);
    i = hit + q.length;
    hit = lower.indexOf(q, i);
  }
  if (i < text.length) parts.push(text.slice(i));
  return parts;
};

const summaryText = (value: unknown, expanded: boolean) => {
  const open = Array.isArray(value) ? "[" : "{";
  const close = Array.isArray(value) ? "]" : "}";
  if (childCount(value) === 0) return `${open}${close}`;
  return expanded ? open : `${open}…${close}`;
};

/** A collapsible, keyboard-navigable tree view of any JSON value. */
const JsonViewer: FC<TypeJsonViewer> = ({
  value,
  label = "JSON",
  rootName,
  defaultExpandDepth = 1,
  pageSize = 100,
  copyable = true,
  searchable = false,
  search,
  toolbar = true,
  maxHeight,
  className,
}) => {
  const [mode, setMode] = useState<ExpandMode>("depth");
  const [overrides, setOverrides] = useState<Map<string, boolean>>(() => new Map());
  const [shown, setShown] = useState<Map<string, number>>(() => new Map());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [innerQuery, setInnerQuery] = useState("");
  const [status, setStatus] = useState("");
  const rowRefs = useRef(new Map<string, HTMLDivElement>());
  const pendingFocus = useRef<string | null>(null);
  const { copy } = useCopyToClipboard();

  const query = search ?? innerQuery;
  const matches = useMemo(() => searchJson(value, query, pathId), [value, query]);

  const rows = useMemo(() => {
    const out: Row[] = [];
    const isExpanded = (id: string, level: number) => {
      const o = overrides.get(id);
      if (o !== undefined) return o;
      if (mode === "all") return true;
      if (mode === "none") return false;
      if (matches.ancestors.has(id)) return true;
      return level - 1 < defaultExpandDepth;
    };
    const visit = (
      v: unknown,
      path: TypeJsonPath,
      name: string | number | undefined,
      level: number,
      parentId: string | undefined,
      ancestors: object[]
    ) => {
      const id = pathId(path);
      const circular = isJsonContainer(v) && ancestors.includes(v);
      const expandable = !circular && isJsonContainer(v) && childCount(v) > 0;
      const expanded = expandable && isExpanded(id, level);
      out.push({ kind: "node", id, path, name, value: v, level, parentId, expandable, expanded, circular });
      if (!expanded) return;
      const container = v as object;
      const total = childCount(container);
      const limit = Math.min(total, shown.get(id) ?? pageSize);
      const next = [...ancestors, container];
      for (const [k, child] of childEntries(container, 0, limit)) {
        visit(child, [...path, k], k, level + 1, id, next);
      }
      if (limit < total) {
        out.push({
          kind: "more",
          id: `${id}#more`,
          parentId: id,
          level: level + 1,
          shown: limit,
          remaining: total - limit,
        });
      }
    };
    visit(value, [], rootName, 1, undefined, []);
    return out;
  }, [value, rootName, overrides, mode, shown, pageSize, defaultExpandDepth, matches]);

  const currentId = activeId && rows.some((r) => r.id === activeId) ? activeId : rows[0]?.id;
  const currentRow = rows.find((r) => r.id === currentId);
  const currentNode = currentRow?.kind === "node" ? currentRow : undefined;

  useEffect(() => {
    if (pendingFocus.current) {
      const el = rowRefs.current.get(pendingFocus.current);
      if (el) {
        el.focus();
        pendingFocus.current = null;
      }
    }
  }, [rows]);

  const focusRow = (id: string) => {
    setActiveId(id);
    const el = rowRefs.current.get(id);
    if (el) el.focus();
    else pendingFocus.current = id;
  };

  const setExpanded = (row: NodeRow, expanded: boolean) => {
    setOverrides((m) => new Map(m).set(row.id, expanded));
  };

  const showMore = (row: MoreRow) => {
    const parent = rows.find((r) => r.id === row.parentId) as NodeRow | undefined;
    setShown((m) => new Map(m).set(row.parentId, row.shown + pageSize));
    if (parent) {
      const firstNew = childEntries(parent.value as object, row.shown, row.shown + 1)[0];
      if (firstNew) {
        const id = pathId([...parent.path, firstNew[0]]);
        setActiveId(id);
        pendingFocus.current = id;
      }
    }
  };

  const expandAll = (expanded: boolean) => {
    setMode(expanded ? "all" : "none");
    // Keep the root itself open on "collapse all" so the tree is never a single closed line.
    setOverrides(expanded ? new Map() : new Map([[pathId([]), true]]));
  };

  const doCopy = async (text: string, what: string) => {
    const ok = await copy(text);
    setStatus(ok ? `Copied ${what}` : "Copy failed");
  };

  const copyValue = (row: NodeRow) => doCopy(valueToClipboardText(row.value), "value");
  const copyPath = (row: NodeRow) => doCopy(formatJsonPath(row.path), `path ${formatJsonPath(row.path)}`);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).getAttribute("role") !== "treeitem") return;
    const idx = rows.findIndex((r) => r.id === currentId);
    if (idx < 0) return;
    const row = rows[idx];
    const moveTo = (i: number) => {
      const target = rows[Math.max(0, Math.min(rows.length - 1, i))];
      if (target) focusRow(target.id);
    };
    switch (e.key) {
      case "ArrowDown":
        moveTo(idx + 1);
        break;
      case "ArrowUp":
        moveTo(idx - 1);
        break;
      case "Home":
        moveTo(0);
        break;
      case "End":
        moveTo(rows.length - 1);
        break;
      case "ArrowRight":
        if (row.kind === "node" && row.expandable) {
          if (!row.expanded) setExpanded(row, true);
          else if (rows[idx + 1]?.parentId === row.id) moveTo(idx + 1);
        }
        break;
      case "ArrowLeft":
        if (row.kind === "node" && row.expanded) setExpanded(row, false);
        else if (row.parentId) focusRow(row.parentId);
        break;
      case "Enter":
      case " ":
        if (row.kind === "more") showMore(row);
        else if (row.expandable) setExpanded(row, !row.expanded);
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  const stop = (e: MouseEvent) => e.stopPropagation();

  const renderRow = (row: Row) => {
    const common = {
      ref: (el: HTMLDivElement | null) => {
        if (el) rowRefs.current.set(row.id, el);
        else rowRefs.current.delete(row.id);
      },
      role: "treeitem",
      "aria-level": row.level,
      tabIndex: row.id === currentId ? 0 : -1,
      onFocus: () => setActiveId(row.id),
      style: { ["--level" as string]: row.level },
    };

    if (row.kind === "more") {
      const n = Math.min(pageSize, row.remaining);
      return (
        <div
          key={row.id}
          {...common}
          className={cx(styles.row, styles.moreRow, row.id === currentId && styles.active)}
          onClick={() => {
            setActiveId(row.id);
            showMore(row);
          }}
        >
          <span className={styles.twisty} aria-hidden="true" />
          <span className={styles.more}>
            Show {n} more <span className={styles.muted}>({row.remaining} hidden)</span>
          </span>
        </div>
      );
    }

    const kind = jsonKind(row.value);
    const isContainer = isJsonContainer(row.value);
    const valueText = row.circular
      ? "[Circular]"
      : isContainer
        ? summaryText(row.value, row.expanded)
        : formatPrimitive(row.value);
    const pathText = formatJsonPath(row.path);
    const nameText = row.name === undefined ? "" : String(row.name);

    return (
      <div
        key={row.id}
        {...common}
        aria-expanded={row.expandable ? row.expanded : undefined}
        data-path={pathText}
        className={cx(styles.row, row.id === currentId && styles.active, row.expandable && styles.expandable)}
        onClick={() => {
          setActiveId(row.id);
          if (row.expandable) setExpanded(row, !row.expanded);
        }}
      >
        <span className={styles.twisty} aria-hidden="true">
          {row.expandable && <Icon name={row.expanded ? "chevronDown" : "chevronRight"} size={14} />}
        </span>
        {nameText && (
          <>
            <span className={cx(styles.key, typeof row.name === "number" && styles.index)}>
              {highlight(nameText, query)}
            </span>
            <span className={styles.colon}>: </span>
          </>
        )}
        {isContainer ? (
          <span className={styles.summary}>
            {row.circular ? (
              <span className={styles.bracket}>{valueText}</span>
            ) : (
              <>
                <span className={styles.srOnly}>{kind} </span>
                <span className={styles.bracket} aria-hidden="true">
                  {valueText}
                </span>
                <span className={styles.count}>{countLabel(row.value)}</span>
              </>
            )}
          </span>
        ) : (
          <span className={cx(styles.value, styles[kind])}>{highlight(valueText, query)}</span>
        )}
        {copyable && (
          <span className={styles.rowActions} aria-hidden="true">
            <button
              type="button"
              tabIndex={-1}
              className={styles.iconButton}
              aria-label={`Copy value of ${pathText}`}
              title="Copy value"
              onClick={(e) => {
                stop(e);
                setActiveId(row.id);
                copyValue(row);
              }}
            >
              <Icon name="contentCopy" size={12} />
            </button>
            <button
              type="button"
              tabIndex={-1}
              className={cx(styles.iconButton, styles.pathButton)}
              aria-label={`Copy path ${pathText}`}
              title="Copy path"
              onClick={(e) => {
                stop(e);
                setActiveId(row.id);
                copyPath(row);
              }}
            >
              $.
            </button>
          </span>
        )}
      </div>
    );
  };

  return (
    <div className={cx(styles.viewer, className)}>
      {toolbar && (
        <div className={styles.toolbar}>
          {searchable && search === undefined && (
            <div className={styles.searchBox}>
              <SearchInput
                value={innerQuery}
                onChange={setInnerQuery}
                placeholder="Search keys and values"
                aria-label="Search keys and values"
                width="fill"
              />
            </div>
          )}
          {query.trim() && (
            <span className={styles.matches} role="status">
              {matches.count === 1 ? "1 match" : `${matches.count} matches`}
            </span>
          )}
          <div className={styles.toolbarActions}>
            <button type="button" className={styles.toolButton} title="Expand all" onClick={() => expandAll(true)}>
              <Icon name="chevronDown" size={14} />
              <span className={styles.buttonLabel}>Expand all</span>
            </button>
            <button type="button" className={styles.toolButton} title="Collapse all" onClick={() => expandAll(false)}>
              <Icon name="chevronRight" size={14} />
              <span className={styles.buttonLabel}>Collapse all</span>
            </button>
            {copyable && (
              <>
                <button
                  type="button"
                  className={styles.toolButton}
                  disabled={!currentNode}
                  title={currentNode ? `Copy the value of ${formatJsonPath(currentNode.path)}` : undefined}
                  onClick={() => currentNode && copyValue(currentNode)}
                >
                  <Icon name="contentCopy" size={14} />
                  <span className={styles.buttonLabel}>Copy value</span>
                </button>
                <button
                  type="button"
                  className={styles.toolButton}
                  disabled={!currentNode}
                  title={currentNode ? formatJsonPath(currentNode.path) : undefined}
                  onClick={() => currentNode && copyPath(currentNode)}
                >
                  <Icon name="contentCopy" size={14} />
                  <span className={styles.buttonLabel}>Copy path</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}
      <div
        role="tree"
        aria-label={label}
        className={styles.tree}
        style={maxHeight ? { maxHeight } : undefined}
        onKeyDown={onKeyDown}
      >
        {rows.map(renderRow)}
      </div>
      <span className={styles.srOnly} role="status" aria-live="polite">
        {status}
      </span>
    </div>
  );
};

export default JsonViewer;
