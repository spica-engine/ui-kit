import {
  CSSProperties,
  FC,
  FocusEvent,
  MouseEvent as ReactMouseEvent,
  ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import useEscapeKey from "@custom-hooks/useEscapeKey";
import { cx } from "@utils/cx";
import { IconName } from "@utils/iconList";
import Icon from "@atoms/icon/Icon";
import styles from "./NavigationMenu.module.scss";

export type TypeNavigationLink = {
  label: ReactNode;
  href: string;
  description?: ReactNode;
  icon?: IconName;
  /** The current page: marked with aria-current="page". */
  current?: boolean;
  onClick?: (event: ReactMouseEvent<HTMLAnchorElement>) => void;
};

export type TypeNavigationGroup = {
  title?: ReactNode;
  links: TypeNavigationLink[];
};

export type TypeNavigationItem =
  | ({ label: string } & Omit<TypeNavigationLink, "label" | "description">)
  | {
      label: string;
      /** Links of the panel, in one column. Use `groups` for several titled columns. */
      links?: TypeNavigationLink[];
      groups?: TypeNavigationGroup[];
      /** Columns of the panel (default: one per group, at most 3). */
      columns?: number;
      /** Extra content at the bottom of the panel. */
      footer?: ReactNode;
    };

export type TypeRenderLink = (props: {
  href: string;
  className: string;
  children: ReactNode;
  "aria-current"?: "page";
  onClick?: (event: ReactMouseEvent<HTMLAnchorElement>) => void;
}) => ReactNode;

export type TypeNavigationMenu = {
  items: TypeNavigationItem[];
  /** Accessible name of the <nav> (default "Main"). */
  "aria-label"?: string;
  /** Content before the items (a logo). */
  start?: ReactNode;
  /** Content after the items (actions). */
  end?: ReactNode;
  /** Below this container width (px) the items collapse into one "Menu" disclosure. */
  collapseBelow?: number;
  /** Text of the collapsed toggle (default "Menu"). */
  menuLabel?: string;
  /** Delay (ms) before a panel opens on pointer hover; 0 disables hover opening. */
  hoverDelay?: number;
  /** Render links with a router component instead of <a>. */
  renderLink?: TypeRenderLink;
  className?: string;
  style?: CSSProperties;
};

type PanelItem = Extract<TypeNavigationItem, { groups?: TypeNavigationGroup[] }>;

const isPanel = (item: TypeNavigationItem): item is PanelItem =>
  !("href" in item && item.href !== undefined) && ("links" in item || "groups" in item);

const groupsOf = (item: PanelItem): TypeNavigationGroup[] =>
  item.groups ?? (item.links ? [{ links: item.links }] : []);

const hasCurrent = (item: TypeNavigationItem) =>
  isPanel(item) ? groupsOf(item).some((g) => g.links.some((l) => l.current)) : !!item.current;

const CLOSE_DELAY = 200;

/**
 * Site / app navigation following the disclosure pattern: links, and buttons that show a
 * panel of links. One panel at a time; Escape closes it and returns focus to its button.
 * Collapses into a single "Menu" disclosure when the container is narrow.
 */
const NavigationMenu: FC<TypeNavigationMenu> = ({
  items,
  "aria-label": ariaLabel = "Main",
  start,
  end,
  collapseBelow = 640,
  menuLabel = "Menu",
  hoverDelay = 150,
  renderLink,
  className,
  style,
}) => {
  const id = useId();
  const navRef = useRef<HTMLElement | null>(null);
  const triggerRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const liRefs = useRef<(HTMLLIElement | null)[]>([]);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const hoverOpenedAt = useRef(0);
  const [open, setOpen] = useState<number | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<number | null>(null);
  const [offset, setOffset] = useState<number>(0);

  const panelId = (i: number) => `${id}-panel-${i}`;

  useLayoutEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const update = () => setCollapsed(el.getBoundingClientRect().width < collapseBelow);
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [collapseBelow]);

  // Switching layouts closes everything.
  useEffect(() => {
    setOpen(null);
    setMobileOpen(false);
    setMobileSection(null);
  }, [collapsed]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Align the open panel under its button, kept inside the navigation's width.
  useLayoutEffect(() => {
    if (open === null) return;
    const nav = navRef.current;
    const li = liRefs.current[open];
    const panel = panelRef.current;
    if (!nav || !li || !panel) return;
    const navBox = nav.getBoundingClientRect();
    const liBox = li.getBoundingClientRect();
    const rtl = getComputedStyle(nav).direction === "rtl";
    const fromStart = rtl ? navBox.right - liBox.right : liBox.left - navBox.left;
    const room = navBox.width - panel.getBoundingClientRect().width;
    setOffset(Math.max(0, Math.min(fromStart, room)));
  }, [open]);

  const anyOpen = open !== null || mobileOpen;

  const closeAll = useCallback(
    (returnFocus: boolean) => {
      window.clearTimeout(timer.current);
      const nav = navRef.current;
      const focusInside = !!nav && nav.contains(document.activeElement);
      if (open !== null) {
        if (returnFocus && focusInside) triggerRefs.current[open]?.focus();
        setOpen(null);
      }
      if (mobileOpen) {
        if (returnFocus && focusInside) menuButtonRef.current?.focus();
        setMobileOpen(false);
      }
    },
    [open, mobileOpen]
  );

  useEscapeKey(anyOpen, () => closeAll(true));

  // A click anywhere outside the navigation closes it.
  useEffect(() => {
    if (!anyOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) closeAll(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [anyOpen, closeAll]);

  const onBlur = (e: FocusEvent<HTMLElement>) => {
    const next = e.relatedTarget as Node | null;
    if (next && !e.currentTarget.contains(next)) closeAll(false);
  };

  const schedule = (fn: () => void, delay: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(fn, delay);
  };

  const link = (
    l: TypeNavigationLink,
    className: string,
    children: ReactNode,
    key?: string | number
  ) => {
    const props = {
      href: l.href,
      className,
      children,
      "aria-current": l.current ? ("page" as const) : undefined,
      onClick: (e: ReactMouseEvent<HTMLAnchorElement>) => {
        l.onClick?.(e);
        // Following a link closes the open panel.
        setOpen(null);
        setMobileOpen(false);
      },
    };
    if (renderLink)
      return (
        <span key={key} className={styles.linkSlot}>
          {renderLink(props)}
        </span>
      );
    return <a key={key} {...props} />;
  };

  const panelLink = (l: TypeNavigationLink, key: number) => (
    <li key={key} className={styles.panelItem}>
      {link(
        l,
        cx(styles.panelLink, l.current && styles.current),
        <>
          {l.icon && (
            <span className={styles.panelIcon} aria-hidden="true">
              <Icon name={l.icon} size={16} />
            </span>
          )}
          <span className={styles.panelText}>
            <span className={styles.panelLabel}>{l.label}</span>
            {l.description && <span className={styles.panelDescription}>{l.description}</span>}
          </span>
        </>
      )}
    </li>
  );

  const renderGroups = (item: PanelItem, index: number, compact = false) =>
    groupsOf(item).map((group, g) => {
      const titleId = `${id}-group-${index}-${g}`;
      return (
        <div key={g} className={styles.group}>
          {group.title && (
            <div id={titleId} className={styles.groupTitle}>
              {group.title}
            </div>
          )}
          <ul
            className={cx(styles.panelList, compact && styles.compactList)}
            aria-labelledby={group.title ? titleId : undefined}
          >
            {group.links.map(panelLink)}
          </ul>
        </div>
      );
    });

  // ── Collapsed: one "Menu" disclosure ────────────────────────────────────
  if (collapsed) {
    const mobileId = `${id}-mobile`;
    return (
      <nav
        ref={navRef}
        aria-label={ariaLabel}
        className={cx(styles.nav, styles.collapsed, className)}
        style={style}
        onBlur={onBlur}
      >
        <div className={styles.bar}>
          {start && <div className={styles.start}>{start}</div>}
          <button
            ref={menuButtonRef}
            type="button"
            className={cx(styles.trigger, styles.menuButton)}
            aria-expanded={mobileOpen}
            aria-controls={mobileId}
            onClick={() => setMobileOpen((o) => !o)}
          >
            <Icon name="list" size={16} />
            <span className={styles.triggerLabel} title={menuLabel}>
              {menuLabel}
            </span>
          </button>
          {end && <div className={styles.end}>{end}</div>}
        </div>
        <div id={mobileId} className={styles.mobilePanel} hidden={!mobileOpen}>
          {mobileOpen && (
            <ul className={styles.mobileList}>
              {items.map((item, i) => {
                if (!isPanel(item)) {
                  return (
                    <li key={i}>
                      {link(
                        item,
                        cx(styles.mobileLink, item.current && styles.current),
                        <>
                          {item.icon && <Icon name={item.icon} size={16} />}
                          <span className={styles.triggerLabel} title={item.label}>
                            {item.label}
                          </span>
                        </>
                      )}
                    </li>
                  );
                }
                const sectionId = `${id}-section-${i}`;
                const expanded = mobileSection === i;
                return (
                  <li key={i}>
                    <button
                      type="button"
                      className={cx(
                        styles.mobileLink,
                        styles.mobileTrigger,
                        hasCurrent(item) && styles.current
                      )}
                      aria-expanded={expanded}
                      aria-controls={sectionId}
                      onClick={() => setMobileSection(expanded ? null : i)}
                    >
                      <span className={styles.triggerLabel} title={item.label}>
                        {item.label}
                      </span>
                      <Icon name="chevronDown" size={14} className={styles.chevron} />
                    </button>
                    <div id={sectionId} className={styles.mobileSection} hidden={!expanded}>
                      {expanded && (
                        <>
                          {renderGroups(item, i, true)}
                          {item.footer && <div className={styles.panelFooter}>{item.footer}</div>}
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </nav>
    );
  }

  // ── Full width: a row of links and panel buttons ────────────────────────
  return (
    <nav
      ref={navRef}
      aria-label={ariaLabel}
      className={cx(styles.nav, className)}
      style={style}
      onBlur={onBlur}
    >
      <div className={styles.bar}>
        {start && <div className={styles.start}>{start}</div>}
        <ul className={styles.list}>
          {items.map((item, i) => {
            if (!isPanel(item)) {
              return (
                <li key={i} className={styles.listItem}>
                  {link(
                    item,
                    cx(styles.trigger, item.current && styles.current),
                    <>
                      {item.icon && <Icon name={item.icon} size={14} />}
                      <span className={styles.triggerLabel} title={item.label}>
                        {item.label}
                      </span>
                    </>
                  )}
                </li>
              );
            }
            const isOpen = open === i;
            const groups = groupsOf(item);
            const columns = item.columns ?? Math.min(3, Math.max(1, groups.length));
            return (
              <li
                key={i}
                ref={(el) => {
                  liRefs.current[i] = el;
                }}
                className={styles.listItem}
                onPointerEnter={(e) => {
                  if (e.pointerType !== "mouse" || hoverDelay <= 0) return;
                  if (open !== null && open !== i) {
                    window.clearTimeout(timer.current);
                    hoverOpenedAt.current = Date.now();
                    setOpen(i);
                    return;
                  }
                  schedule(() => {
                    hoverOpenedAt.current = Date.now();
                    setOpen(i);
                  }, hoverDelay);
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType !== "mouse" || hoverDelay <= 0) return;
                  // Only close what hover opened; a clicked-open panel stays until clicked away.
                  if (open === i && hoverOpenedAt.current) {
                    schedule(() => {
                      hoverOpenedAt.current = 0;
                      setOpen((o) => (o === i ? null : o));
                    }, CLOSE_DELAY);
                  } else if (open !== i) window.clearTimeout(timer.current);
                }}
              >
                <button
                  ref={(el) => {
                    triggerRefs.current[i] = el;
                  }}
                  type="button"
                  className={cx(
                    styles.trigger,
                    isOpen && styles.open,
                    hasCurrent(item) && styles.current
                  )}
                  aria-expanded={isOpen}
                  aria-controls={panelId(i)}
                  onClick={() => {
                    window.clearTimeout(timer.current);
                    // A click right after hover opened the panel keeps it open.
                    if (isOpen && Date.now() - hoverOpenedAt.current < 600) {
                      hoverOpenedAt.current = 0;
                      return;
                    }
                    hoverOpenedAt.current = 0;
                    setOpen(isOpen ? null : i);
                  }}
                >
                  <span className={styles.triggerLabel} title={item.label}>
                    {item.label}
                  </span>
                  <Icon name="chevronDown" size={14} className={styles.chevron} />
                </button>
                <div
                  ref={isOpen ? panelRef : undefined}
                  id={panelId(i)}
                  className={styles.panel}
                  hidden={!isOpen}
                  style={
                    {
                      "--nav-columns": columns,
                      insetInlineStart: offset,
                    } as CSSProperties
                  }
                >
                  {isOpen && (
                    <>
                      <div className={styles.columns}>{renderGroups(item, i)}</div>
                      {item.footer && <div className={styles.panelFooter}>{item.footer}</div>}
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        {end && <div className={styles.end}>{end}</div>}
      </div>
    </nav>
  );
};

export default NavigationMenu;
