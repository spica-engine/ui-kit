import {
  CSSProperties,
  FC,
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import Icon from "@atoms/icon/Icon";
import Spinner from "@atoms/spinner/Spinner";
import { IconName } from "@utils/iconList";
import { cx } from "@utils/cx";
import styles from "./TreeView.module.scss";

export type TreeNode = {
  id: string;
  /** Plain-text label: shown (single line, ellipsis), used for type-ahead and the tooltip. */
  label: string;
  /** An icon name from the kit, or any element. */
  icon?: IconName | ReactNode;
  children?: TreeNode[];
  disabled?: boolean;
  /** The node has children that are not loaded yet (see `loadChildren`). */
  hasChildren?: boolean;
};

export type TreeSelectionMode = "none" | "single" | "multiple";

export type TreeLabelState = {
  level: number;
  expanded: boolean;
  selected: boolean;
  loading: boolean;
};

export type TypeTreeView = {
  items: TreeNode[];
  /** Controlled expanded node ids. */
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (expanded: string[]) => void;
  /**
   * `single`: one selected node (aria-selected). `multiple`: checkboxes (aria-checked); checking a
   * parent checks its loaded descendants and parents show a mixed state. `none`: no selection.
   */
  selectionMode?: TreeSelectionMode;
  /** Controlled selected (checked) node ids. */
  selected?: string[];
  defaultSelected?: string[];
  onSelectionChange?: (selected: string[]) => void;
  /**
   * Lazy loading: called the first time a node with `hasChildren` and no `children` expands.
   * Resolve with the children, or update `items` yourself and resolve with nothing.
   */
  loadChildren?: (node: TreeNode) => Promise<TreeNode[] | void>;
  /** Custom label content (the row keeps its chevron, checkbox and icon). */
  renderLabel?: (node: TreeNode, state: TreeLabelState) => ReactNode;
  /** Called with Enter on a node or a click on it (after selection). */
  onItemActivate?: (node: TreeNode) => void;
  /** Vertical lines showing the nesting. */
  showGuides?: boolean;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  loadingLabel?: string;
  loadErrorLabel?: string;
  className?: string;
};

type Row = {
  node: TreeNode;
  level: number;
  parentId: string | null;
  posinset: number;
  setsize: number;
};

type NodeInfo = { node: TreeNode; parentId: string | null; level: number };

const TYPEAHEAD_RESET_MS = 500;

const useControllable = (
  value: string[] | undefined,
  defaultValue: string[] | undefined,
  onChange?: (next: string[]) => void
) => {
  const [internal, setInternal] = useState<string[]>(defaultValue ?? []);
  const current = value ?? internal;
  const ref = useRef(current);
  ref.current = current;
  const set = useCallback(
    (next: string[]) => {
      ref.current = next;
      if (value === undefined) setInternal(next);
      onChange?.(next);
    },
    [value, onChange]
  );
  return [current, set, ref] as const;
};

const TreeView: FC<TypeTreeView> = ({
  items,
  expanded: expandedProp,
  defaultExpanded,
  onExpandedChange,
  selectionMode = "single",
  selected: selectedProp,
  defaultSelected,
  onSelectionChange,
  loadChildren,
  renderLabel,
  onItemActivate,
  showGuides = true,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  loadingLabel = "Loading…",
  loadErrorLabel = "Could not load items",
  className,
}) => {
  const baseId = useId();
  const treeRef = useRef<HTMLUListElement | null>(null);
  const itemRefs = useRef(new Map<string, HTMLLIElement>());
  const [expandedList, setExpandedList, expandedRef] = useControllable(
    expandedProp,
    defaultExpanded,
    onExpandedChange
  );
  const [selectedList, setSelectedList, selectedRef] = useControllable(
    selectedProp,
    defaultSelected,
    onSelectionChange
  );
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<Record<string, TreeNode[]>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const pending = useRef(new Set<string>());
  const typeahead = useRef({ text: "", time: 0 });

  const expandedSet = useMemo(() => new Set(expandedList), [expandedList]);
  const selectedSet = useMemo(() => new Set(selectedList), [selectedList]);

  const childrenOf = useCallback(
    (node: TreeNode): TreeNode[] | undefined => node.children ?? loaded[node.id],
    [loaded]
  );
  const isExpandable = useCallback(
    (node: TreeNode) => !!(childrenOf(node)?.length || (node.hasChildren && !childrenOf(node))),
    [childrenOf]
  );

  // Every known node (including inside collapsed branches) for parent lookups and cascades.
  const infoById = useMemo(() => {
    const map = new Map<string, NodeInfo>();
    const walk = (nodes: TreeNode[], parentId: string | null, level: number) => {
      nodes.forEach((node) => {
        map.set(node.id, { node, parentId, level });
        const kids = childrenOf(node);
        if (kids) walk(kids, node.id, level + 1);
      });
    };
    walk(items, null, 1);
    return map;
  }, [items, childrenOf]);

  // Visible treeitems in document order (keyboard navigation operates on this list).
  const rows = useMemo(() => {
    const out: Row[] = [];
    const walk = (nodes: TreeNode[], parentId: string | null, level: number) => {
      nodes.forEach((node, index) => {
        out.push({ node, level, parentId, posinset: index + 1, setsize: nodes.length });
        const kids = childrenOf(node);
        if (expandedSet.has(node.id) && kids) walk(kids, node.id, level + 1);
      });
    };
    walk(items, null, 1);
    return out;
  }, [items, childrenOf, expandedSet]);

  // ── Multi-select state (tri-state checkboxes) ────────────────────────────
  const checkState = useMemo(() => {
    const cache = new Map<string, boolean | "mixed">();
    const compute = (node: TreeNode): boolean | "mixed" => {
      const known = cache.get(node.id);
      if (known !== undefined) return known;
      const kids = childrenOf(node)?.filter((k) => !k.disabled);
      let state: boolean | "mixed";
      if (!kids || kids.length === 0) state = selectedSet.has(node.id);
      else {
        const states = kids.map(compute);
        state = states.every((s) => s === true) ? true : states.every((s) => s === false) ? false : "mixed";
      }
      cache.set(node.id, state);
      return state;
    };
    return (node: TreeNode) => compute(node);
  }, [childrenOf, selectedSet]);

  const descendants = useCallback(
    (node: TreeNode): TreeNode[] => {
      const out: TreeNode[] = [];
      const walk = (n: TreeNode) =>
        childrenOf(n)?.forEach((k) => {
          if (k.disabled) return;
          out.push(k);
          walk(k);
        });
      walk(node);
      return out;
    },
    [childrenOf]
  );

  /** Recomputes the ids of ancestors so a parent is selected exactly when all its children are. */
  const normalizeAncestors = useCallback(
    (set: Set<string>, startId: string | null) => {
      let id = startId;
      while (id) {
        const info = infoById.get(id);
        if (!info) break;
        const kids = childrenOf(info.node)?.filter((k) => !k.disabled) ?? [];
        if (kids.length) {
          if (kids.every((k) => set.has(k.id))) set.add(id);
          else set.delete(id);
        }
        id = info.parentId;
      }
    },
    [infoById, childrenOf]
  );

  const toggleChecked = (node: TreeNode) => {
    const set = new Set(selectedRef.current);
    const next = checkState(node) !== true;
    [node, ...descendants(node)].forEach((n) => (next ? set.add(n.id) : set.delete(n.id)));
    normalizeAncestors(set, infoById.get(node.id)?.parentId ?? null);
    setSelectedList(Array.from(set));
  };

  const select = (node: TreeNode) => {
    if (node.disabled || selectionMode === "none") return;
    if (selectionMode === "multiple") toggleChecked(node);
    else if (!(selectedRef.current.length === 1 && selectedRef.current[0] === node.id)) setSelectedList([node.id]);
  };

  // ── Expansion & lazy loading ─────────────────────────────────────────────
  const setExpanded = (ids: string[], open: boolean) => {
    const set = new Set(expandedRef.current);
    let changed = false;
    ids.forEach((id) => {
      if (open === set.has(id)) return;
      changed = true;
      if (open) set.add(id);
      else set.delete(id);
    });
    if (changed) setExpandedList(Array.from(set));
  };

  const expand = (node: TreeNode) => {
    if (!isExpandable(node)) return;
    setFailed((f) => (f[node.id] ? { ...f, [node.id]: false } : f));
    setExpanded([node.id], true);
  };

  const collapse = (node: TreeNode) => {
    setExpanded([node.id], false);
    // Keep focus visible: if it was inside the collapsed branch, move it to the node.
    let id = focusedId ? infoById.get(focusedId)?.parentId ?? null : null;
    while (id) {
      if (id === node.id) {
        focusItem(node.id);
        break;
      }
      id = infoById.get(id)?.parentId ?? null;
    }
  };

  const toggle = (node: TreeNode) => (expandedSet.has(node.id) ? collapse(node) : expand(node));

  useEffect(() => {
    if (!loadChildren) return;
    rows.forEach(({ node }) => {
      if (
        !expandedSet.has(node.id) ||
        !node.hasChildren ||
        childrenOf(node) ||
        pending.current.has(node.id) ||
        failed[node.id]
      )
        return;
      pending.current.add(node.id);
      setLoading((l) => ({ ...l, [node.id]: true }));
      loadChildren(node)
        .then((kids) => {
          if (kids) {
            setLoaded((l) => ({ ...l, [node.id]: kids }));
            // A checked parent passes its state on to the children that just arrived.
            if (selectionMode === "multiple" && selectedRef.current.includes(node.id) && kids.length) {
              const set = new Set(selectedRef.current);
              kids.forEach((k) => !k.disabled && set.add(k.id));
              setSelectedList(Array.from(set));
            }
          }
        })
        .catch(() => setFailed((f) => ({ ...f, [node.id]: true })))
        .finally(() => {
          pending.current.delete(node.id);
          setLoading((l) => ({ ...l, [node.id]: false }));
        });
    });
  }, [rows, expandedSet, loadChildren, childrenOf, failed, selectionMode, selectedRef, setSelectedList]);

  // ── Focus (roving tabindex) ──────────────────────────────────────────────
  const visibleIds = useMemo(() => new Set(rows.map((r) => r.node.id)), [rows]);
  // The focused item, else its nearest visible ancestor (its branch was collapsed), else the
  // first selected item, else the first item.
  const visibleAncestor = (id: string | null) => {
    let current = id;
    while (current && !visibleIds.has(current)) current = infoById.get(current)?.parentId ?? null;
    return current;
  };
  const tabStopId =
    visibleAncestor(focusedId) ??
    rows.find((r) => selectedSet.has(r.node.id))?.node.id ??
    rows[0]?.node.id;

  function focusItem(id: string | undefined) {
    if (!id) return;
    setFocusedId(id);
    itemRefs.current.get(id)?.focus();
  }

  const rowIndex = (id: string) => rows.findIndex((r) => r.node.id === id);

  const handleTypeahead = (char: string, currentId: string) => {
    const now = Date.now();
    const t = typeahead.current;
    t.text = now - t.time > TYPEAHEAD_RESET_MS ? char : t.text + char;
    t.time = now;
    const query = t.text.toLocaleLowerCase();
    // A repeated single letter cycles through matches; otherwise search from the current item.
    const repeated = query.length > 1 && query.split("").every((c) => c === query[0]);
    const needle = repeated ? query[0] : query;
    const start = rowIndex(currentId);
    const offset = needle.length === 1 ? 1 : 0;
    for (let i = 0; i < rows.length; i++) {
      const row = rows[(start + offset + i) % rows.length];
      if (row.node.label.toLocaleLowerCase().startsWith(needle)) {
        focusItem(row.node.id);
        return;
      }
    }
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLUListElement>) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>("[data-tree-id]");
    if (!target || event.altKey) return;
    const id = target.dataset.treeId!;
    const index = rowIndex(id);
    const row = rows[index];
    if (!row) return;
    const { node } = row;
    const rtl = getComputedStyle(treeRef.current ?? target).direction === "rtl";
    let key = event.key;
    // Right/Left follow the visual direction: in RTL, Left opens and Right closes.
    if (rtl && key === "ArrowRight") key = "ArrowLeft";
    else if (rtl && key === "ArrowLeft") key = "ArrowRight";

    if (event.ctrlKey || event.metaKey) return;
    let handled = true;
    switch (key) {
      case "ArrowDown":
        focusItem(rows[index + 1]?.node.id);
        break;
      case "ArrowUp":
        focusItem(rows[index - 1]?.node.id);
        break;
      case "Home":
        focusItem(rows[0]?.node.id);
        break;
      case "End":
        focusItem(rows[rows.length - 1]?.node.id);
        break;
      case "ArrowRight":
        if (!isExpandable(node)) break;
        if (!expandedSet.has(node.id)) expand(node);
        else {
          const next = rows[index + 1];
          if (next && next.parentId === node.id) focusItem(next.node.id);
        }
        break;
      case "ArrowLeft":
        if (isExpandable(node) && expandedSet.has(node.id)) collapse(node);
        else if (row.parentId) focusItem(row.parentId);
        break;
      case "Enter":
        if (selectionMode === "none") {
          if (isExpandable(node)) toggle(node);
        } else select(node);
        if (!node.disabled) onItemActivate?.(node);
        break;
      case " ":
        if (selectionMode === "none") {
          if (isExpandable(node)) toggle(node);
        } else select(node);
        break;
      case "*": {
        const siblings = rows.filter((r) => r.parentId === row.parentId && isExpandable(r.node));
        setExpanded(
          siblings.map((r) => r.node.id),
          true
        );
        break;
      }
      default:
        if (event.key.length === 1 && /\S/.test(event.key)) handleTypeahead(event.key, id);
        else handled = false;
    }
    if (handled) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const onRowClick = (event: ReactMouseEvent, node: TreeNode) => {
    focusItem(node.id);
    if (selectionMode === "none" || node.disabled) {
      if (isExpandable(node) && !node.disabled) toggle(node);
    } else select(node);
    if (!node.disabled) onItemActivate?.(node);
    event.stopPropagation();
  };

  // ── Rendering ────────────────────────────────────────────────────────────
  // Flat list of treeitems with explicit aria-level/setsize/posinset (as in JsonViewer): nesting
  // the children inside a parent treeitem would make the parent's accessible name include all of
  // its descendants' text. Indentation and guides come from `--tree-level`.
  const renderIcon = (icon: TreeNode["icon"]) => {
    if (icon === undefined || icon === null || icon === false) return null;
    return (
      <span className={styles.icon} aria-hidden="true">
        {typeof icon === "string" ? <Icon name={icon as IconName} size="sm" /> : icon}
      </span>
    );
  };

  const domId = (id: string, suffix: string) => `${baseId}-${id.replace(/\s/g, "_")}-${suffix}`;

  const renderRow = ({ node, level, posinset, setsize }: Row) => {
    const expandable = isExpandable(node);
    const isExpanded = expandable && expandedSet.has(node.id);
    const kids = childrenOf(node);
    const isLoading = !!loading[node.id];
    const isFailed = isExpanded && !kids && !!failed[node.id];
    const check = selectionMode === "multiple" ? checkState(node) : false;
    const isSelected = selectionMode === "single" ? selectedSet.has(node.id) : check === true;
    const labelId = domId(node.id, "label");
    const errorId = domId(node.id, "error");
    const childStyle = { "--tree-level": level + 1 } as CSSProperties;

    const out: ReactNode[] = [
      <li
        key={node.id}
        ref={(el) => {
          if (el) itemRefs.current.set(node.id, el);
          else itemRefs.current.delete(node.id);
        }}
        role="treeitem"
        data-tree-id={node.id}
        aria-labelledby={labelId}
        aria-describedby={isFailed ? errorId : undefined}
        aria-level={level}
        aria-setsize={setsize}
        aria-posinset={posinset}
        aria-expanded={expandable ? isExpanded : undefined}
        aria-selected={selectionMode === "single" ? isSelected : undefined}
        aria-checked={selectionMode === "multiple" ? (check === "mixed" ? "mixed" : check) : undefined}
        aria-disabled={node.disabled || undefined}
        aria-busy={isLoading || undefined}
        tabIndex={node.id === tabStopId ? 0 : -1}
        className={cx(styles.item, isSelected && styles.selected, node.disabled && styles.disabled)}
        style={{ "--tree-level": level } as CSSProperties}
        onFocus={(e) => {
          if (e.target === e.currentTarget) setFocusedId(node.id);
        }}
        onClick={(e) => onRowClick(e, node)}
      >
        {expandable ? (
          <span
            className={cx(styles.chevron, isExpanded && styles.expanded)}
            aria-hidden="true"
            onClick={(e) => {
              e.stopPropagation();
              focusItem(node.id);
              toggle(node);
            }}
          >
            <Icon name="chevronRight" size="sm" />
          </span>
        ) : (
          <span className={styles.chevronSpacer} aria-hidden="true" />
        )}
        {selectionMode === "multiple" && (
          <span
            className={cx(styles.checkbox, check === true && styles.checked, check === "mixed" && styles.mixed)}
            aria-hidden="true"
          >
            {check === true && <Icon name="check" size={12} />}
          </span>
        )}
        {renderIcon(node.icon)}
        <span id={labelId} className={styles.label} title={node.label}>
          {renderLabel
            ? renderLabel(node, { level, expanded: isExpanded, selected: isSelected, loading: isLoading })
            : node.label}
        </span>
      </li>,
    ];

    // Status rows are visual only (the tree may only own treeitems); screen readers get
    // aria-busy on the parent, the live region below and aria-describedby for errors.
    if (isExpanded && !kids && isLoading)
      out.push(
        <li key={`${node.id}-loading`} role="none" aria-hidden="true" className={styles.status} style={childStyle}>
          <Spinner size="small" aria-label={loadingLabel} />
          <span>{loadingLabel}</span>
        </li>
      );
    if (isFailed && !isLoading)
      out.push(
        <li
          key={`${node.id}-error`}
          id={errorId}
          role="none"
          aria-hidden="true"
          className={cx(styles.status, styles.error)}
          style={childStyle}
        >
          <Icon name="alertCircle" size="sm" />
          <span>{loadErrorLabel}</span>
        </li>
      );
    return out;
  };

  const anyLoading = rows.some((r) => loading[r.node.id] && expandedSet.has(r.node.id));
  const anyFailed = rows.some((r) => failed[r.node.id] && expandedSet.has(r.node.id));

  return (
    <div className={cx(styles.root, className)}>
      <ul
        ref={treeRef}
        role="tree"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-multiselectable={selectionMode === "multiple" || undefined}
        className={cx(styles.tree, showGuides && styles.guides)}
        onKeyDown={onKeyDown}
      >
        {rows.map(renderRow)}
      </ul>
      <div role="status" className={styles.srOnly}>
        {anyLoading ? loadingLabel : anyFailed ? loadErrorLabel : ""}
      </div>
    </div>
  );
};

export default TreeView;
