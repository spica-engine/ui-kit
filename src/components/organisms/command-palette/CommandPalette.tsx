import { FC, KeyboardEvent, ReactNode, useEffect, useId, useMemo, useRef, useState } from "react";
import { cx } from "@utils/cx";
import { IconName } from "@utils/iconList";
import Icon from "@atoms/icon/Icon";
import Modal from "@atoms/modal/Modal";
import styles from "./CommandPalette.module.scss";

export type TypeCommand = {
  id: string;
  label: string;
  /** Heading the command is listed under ("Pages", "Projects", "Actions"…). */
  group?: string;
  icon?: IconName;
  /** Extra words that should match (aliases, ids). */
  keywords?: string[];
  description?: string;
  shortcut?: string;
  onSelect: () => void;
};

export type TypeCommandPalette = {
  commands: TypeCommand[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  placeholder?: string;
  /** Shown when nothing matches. */
  emptyText?: ReactNode;
  /** Most results listed per group while typing. */
  limitPerGroup?: number;
};

/**
 * Scores a fuzzy match of `query` in `text` (all query letters in order). Higher is better;
 * -1 means no match. Returns the matched positions for highlighting.
 */
export const fuzzyMatch = (query: string, text: string): { score: number; positions: number[] } => {
  const q = query.toLowerCase();
  const t = text.toLowerCase();
  if (!q) return { score: 0, positions: [] };
  const direct = t.indexOf(q);
  if (direct >= 0) {
    const positions = Array.from({ length: q.length }, (_, i) => direct + i);
    const wordStart = direct === 0 || /[\s/_\-.]/.test(t[direct - 1]);
    return { score: 1000 - direct + (wordStart ? 200 : 0) + (direct === 0 ? 300 : 0), positions };
  }
  const positions: number[] = [];
  let score = 0;
  let ti = 0;
  let prev = -2;
  for (const ch of q) {
    const found = t.indexOf(ch, ti);
    if (found < 0) return { score: -1, positions: [] };
    score += found === prev + 1 ? 15 : 1;
    if (found === 0 || /[\s/_\-.]/.test(t[found - 1])) score += 10;
    positions.push(found);
    prev = found;
    ti = found + 1;
  }
  return { score: score - (t.length - q.length) * 0.1, positions };
};

const Highlighted: FC<{ text: string; positions: number[] }> = ({ text, positions }) => {
  if (!positions.length) return <>{text}</>;
  const set = new Set(positions);
  return (
    <>
      {text.split("").map((ch, i) =>
        set.has(i) ? (
          <mark key={i} className={styles.match}>
            {ch}
          </mark>
        ) : (
          ch
        )
      )}
    </>
  );
};

/** ⌘K-style command palette: search and run commands from the keyboard. */
const CommandPalette: FC<TypeCommandPalette> = ({
  commands,
  open,
  onOpenChange,
  placeholder = "Search or jump to…",
  emptyText = "No results",
  limitPerGroup = 8,
}) => {
  const id = useId();
  const listId = `${id}-list`;
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
    }
  }, [open]);

  const results = useMemo(() => {
    const scored = commands
      .map((c) => {
        const label = fuzzyMatch(query, c.label);
        const extra = Math.max(
          -1,
          ...(c.keywords ?? []).map((k) => fuzzyMatch(query, k).score - 50)
        );
        const score = Math.max(label.score, extra);
        return { command: c, score, positions: label.score >= extra ? label.positions : [] };
      })
      .filter((r) => !query || r.score >= 0);
    if (query) scored.sort((a, b) => b.score - a.score);
    // Group, keeping the best group first while typing.
    const groups = new Map<string, typeof scored>();
    for (const r of scored) {
      const g = r.command.group ?? "";
      const list = groups.get(g) ?? [];
      if (!query || list.length < limitPerGroup) list.push(r);
      groups.set(g, list);
    }
    return [...groups.entries()];
  }, [commands, query, limitPerGroup]);

  const flat = useMemo(() => results.flatMap(([, list]) => list), [results]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const run = (index: number) => {
    const r = flat[index];
    if (!r) return;
    onOpenChange(false);
    r.command.onSelect();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (flat.length ? (a + 1) % flat.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (flat.length ? (a - 1 + flat.length) % flat.length : 0));
    } else if (e.key === "Home" && e.ctrlKey) {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End" && e.ctrlKey) {
      e.preventDefault();
      setActive(flat.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(active);
    }
  };

  let index = -1;

  return (
    <Modal
      isOpen={open}
      onClose={() => onOpenChange(false)}
      showCloseButton={false}
      aria-label="Command palette"
      className={styles.palette}
      portalClassName={styles.portal}
    >
      <div className={styles.searchRow} data-input-box="">
        <Icon name="search" size={16} className={styles.searchIcon} />
        <input
          className={styles.input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={flat.length ? `${id}-opt-${active}` : undefined}
          aria-label="Search commands"
          spellCheck={false}
          autoComplete="off"
          data-autofocus=""
        />
        <kbd className={styles.esc}>Esc</kbd>
      </div>
      {flat.length === 0 && (
        <div className={styles.empty} role="status">
          {emptyText}
        </div>
      )}
      <div
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label="Commands"
        className={styles.list}
        hidden={flat.length === 0}
      >
        {results.map(([group, list]) =>
          list.length === 0 ? null : (
            <div key={group || "_"} role="group" aria-labelledby={group ? `${id}-g-${group}` : undefined}>
              {group && (
                <div id={`${id}-g-${group}`} className={styles.groupLabel} role="presentation">
                  {group}
                </div>
              )}
              {list.map((r) => {
                index += 1;
                const i = index;
                return (
                  <div
                    key={r.command.id}
                    id={`${id}-opt-${i}`}
                    data-index={i}
                    role="option"
                    aria-selected={i === active}
                    className={cx(styles.option, i === active && styles.active)}
                    onPointerMove={() => i !== active && setActive(i)}
                    onClick={() => run(i)}
                  >
                    <span className={styles.icon} aria-hidden="true">
                      {r.command.icon && <Icon name={r.command.icon} size={14} />}
                    </span>
                    <span className={styles.text}>
                      <span className={styles.label}>
                        <Highlighted text={r.command.label} positions={r.positions} />
                      </span>
                      {r.command.description && (
                        <span className={styles.description}>{r.command.description}</span>
                      )}
                    </span>
                    {r.command.shortcut && <kbd className={styles.shortcut}>{r.command.shortcut}</kbd>}
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>
      <div className={styles.footer} aria-hidden="true">
        <span>
          <kbd>↑</kbd>
          <kbd>↓</kbd> to move
        </span>
        <span>
          <kbd>↵</kbd> to open
        </span>
      </div>
    </Modal>
  );
};

export default CommandPalette;

/**
 * Opens the palette on ⌘K / Ctrl+K. Returns `[open, setOpen]` to pass to <CommandPalette>.
 */
export const useCommandPaletteHotkey = (key = "k") => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === key) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [key]);
  return [open, setOpen] as const;
};
