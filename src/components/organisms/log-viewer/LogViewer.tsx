import { FC, ReactNode, UIEvent, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import styles from "./LogViewer.module.scss";

export type TypeLogLevel = "debug" | "info" | "warn" | "error";

export type TypeLogLine = {
  id?: string | number;
  timestamp?: string | number | Date;
  level?: TypeLogLevel;
  message: string;
};

export type TypeLogViewer = {
  lines: TypeLogLine[];
  /** Accessible name of the log region. */
  label?: string;
  /** Height of the scroll area in px. */
  height?: number;
  /** Start following new lines (auto-scroll). Scrolling up pauses it. */
  follow?: boolean;
  /** Show the level filters and search box. */
  toolbar?: boolean;
  /** Extra controls on the right of the toolbar (e.g. a Clear or Download button). */
  actions?: ReactNode;
  /** Announce new lines to screen readers (off by default: busy logs are noisy). */
  announce?: boolean;
  className?: string;
};

const ROW_HEIGHT = 20;
const OVERSCAN = 12;
const LEVELS: TypeLogLevel[] = ["debug", "info", "warn", "error"];

const formatTime = (t: TypeLogLine["timestamp"]) => {
  if (t === undefined) return "";
  const d = t instanceof Date ? t : new Date(t);
  if (Number.isNaN(d.getTime())) return String(t);
  return d.toLocaleTimeString(undefined, { hour12: false }) + "." + String(d.getMilliseconds()).padStart(3, "0");
};

// ── ANSI colours (SGR 0/1/22/39 and 30–37, 90–97) ──────────────────────────────
const ANSI = /\x1b\[([\d;]*)m/g;
type Segment = { text: string; color?: number; bold?: boolean };

const parseAnsi = (input: string): Segment[] => {
  const out: Segment[] = [];
  let color: number | undefined;
  let bold = false;
  let last = 0;
  let m: RegExpExecArray | null;
  ANSI.lastIndex = 0;
  while ((m = ANSI.exec(input))) {
    if (m.index > last) out.push({ text: input.slice(last, m.index), color, bold });
    for (const code of (m[1] || "0").split(";").map(Number)) {
      if (code === 0) {
        color = undefined;
        bold = false;
      } else if (code === 1) bold = true;
      else if (code === 22) bold = false;
      else if (code === 39) color = undefined;
      else if ((code >= 30 && code <= 37) || (code >= 90 && code <= 97)) color = code;
    }
    last = ANSI.lastIndex;
  }
  if (last < input.length) out.push({ text: input.slice(last), color, bold });
  // Drop any other escape sequences.
  return out.map((s) => ({ ...s, text: s.text.replace(/\x1b\[[\d;?]*[A-Za-z]/g, "") }));
};

const stripAnsi = (s: string) => s.replace(/\x1b\[[\d;?]*[A-Za-z]/g, "");

const highlight = (text: string, query: string): ReactNode => {
  if (!query) return text;
  const lower = text.toLowerCase();
  const q = query.toLowerCase();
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

/** A virtualised log stream with level filters, search, ANSI colours and follow mode. */
const LogViewer: FC<TypeLogViewer> = ({
  lines,
  label = "Logs",
  height = 320,
  follow = true,
  toolbar = true,
  actions,
  announce = false,
  className,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [following, setFollowing] = useState(follow);
  const [levels, setLevels] = useState<Record<TypeLogLevel, boolean>>({
    debug: true,
    info: true,
    warn: true,
    error: true,
  });
  const [query, setQuery] = useState("");
  const seenCount = useRef(0);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lines.filter(
      (l) => levels[l.level ?? "info"] && (!q || stripAnsi(l.message).toLowerCase().includes(q))
    );
  }, [lines, levels, query]);

  const counts = useMemo(() => {
    const c: Record<TypeLogLevel, number> = { debug: 0, info: 0, warn: 0, error: 0 };
    for (const l of lines) c[l.level ?? "info"]++;
    return c;
  }, [lines]);

  // Follow: stick to the bottom as lines arrive.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (following) {
      el.scrollTop = el.scrollHeight;
      setScrollTop(el.scrollTop);
      seenCount.current = visible.length;
    }
  }, [visible.length, following]);

  useEffect(() => {
    if (following) seenCount.current = visible.length;
  }, [following, visible.length]);

  const onScroll = (e: UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    setScrollTop(el.scrollTop);
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < ROW_HEIGHT;
    if (atBottom !== following) setFollowing(atBottom);
  };

  const jumpToLatest = () => {
    setFollowing(true);
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  };

  const start = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const end = Math.min(visible.length, Math.ceil((scrollTop + height) / ROW_HEIGHT) + OVERSCAN);
  const unseen = following ? 0 : Math.max(0, visible.length - seenCount.current);

  return (
    <div className={cx(styles.viewer, className)}>
      {toolbar && (
        <div className={styles.toolbar}>
          <div className={styles.levels} role="group" aria-label="Levels">
            {LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                aria-pressed={levels[lvl]}
                className={cx(styles.levelToggle, styles[lvl], levels[lvl] && styles.on)}
                onClick={() => setLevels((s) => ({ ...s, [lvl]: !s[lvl] }))}
              >
                {lvl}
                <span className={styles.count}>{counts[lvl]}</span>
              </button>
            ))}
          </div>
          <label className={styles.search} data-input-box="">
            <Icon name="search" size={12} />
            <input
              type="search"
              value={query}
              placeholder="Filter"
              aria-label="Filter log lines"
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          {actions && <div className={styles.actions}>{actions}</div>}
        </div>
      )}
      <div className={styles.frame}>
        <div
          ref={scrollRef}
          role="log"
          aria-label={label}
          aria-live={announce ? "polite" : "off"}
          tabIndex={0}
          className={styles.scroll}
          style={{ height }}
          onScroll={onScroll}
        >
          <div className={styles.sizer} style={{ height: visible.length * ROW_HEIGHT }}>
            {visible.slice(start, end).map((line, i) => {
              const index = start + i;
              const level = line.level ?? "info";
              return (
                <div
                  key={line.id ?? index}
                  className={cx(styles.row, styles[level])}
                  style={{ top: index * ROW_HEIGHT, height: ROW_HEIGHT }}
                >
                  {line.timestamp !== undefined && (
                    <span className={styles.time}>{formatTime(line.timestamp)}</span>
                  )}
                  <span className={styles.level}>{level}</span>
                  <span className={styles.message}>
                    {parseAnsi(line.message).map((seg, k) => (
                      <span
                        key={k}
                        className={cx(seg.color && styles[`c${seg.color}`], seg.bold && styles.bold)}
                      >
                        {highlight(seg.text, query.trim())}
                      </span>
                    ))}
                  </span>
                </div>
              );
            })}
          </div>
          {visible.length === 0 && (
            <div className={styles.empty}>{lines.length ? "No lines match the filter." : "No logs yet."}</div>
          )}
        </div>
        {!following && (
          <button type="button" className={styles.jump} onClick={jumpToLatest}>
            <Icon name="arrowDown" size={12} />
            {unseen > 0 ? `${unseen} new line${unseen === 1 ? "" : "s"}` : "Jump to latest"}
          </button>
        )}
      </div>
    </div>
  );
};

export default LogViewer;
