import {
  CSSProperties,
  FC,
  KeyboardEvent,
  ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import styles from "./AppShell.module.scss";

export type TypeAppShell = {
  /** Main content, rendered inside the `<main>` landmark. */
  children: ReactNode;
  /** Sidebar content. */
  sidebar?: ReactNode;
  /** Top bar content, rendered inside a `<header>` (banner landmark). */
  topbar?: ReactNode;
  /** Element of the sidebar: `nav` (default), `aside` or a plain `div`. */
  sidebarAs?: "nav" | "aside" | "div";
  /** Accessible name of the sidebar landmark. */
  sidebarLabel?: string;
  /** Sidebar width (number = px). Default: the `--size-sidebar-w` token. */
  sidebarWidth?: number | string;
  /** Show a toggle that collapses the sidebar on wide layouts. */
  collapsible?: boolean;
  /** Controlled open state of the sidebar (inline on wide layouts, drawer on narrow ones). */
  sidebarOpen?: boolean;
  /** Initial open state on wide layouts (default true). Narrow layouts start closed. */
  defaultSidebarOpen?: boolean;
  onSidebarOpenChange?: (open: boolean) => void;
  /** Below this width (px) of the shell the sidebar becomes an overlay drawer. 0 disables it. */
  overlayBreakpoint?: number;
  /** Accessible name of the sidebar toggle button. */
  toggleLabel?: string;
  className?: string;
  /** Class of the `<main>` element. */
  mainClassName?: string;
  style?: CSSProperties;
};

/**
 * Application frame: a top bar (`<header>`), a sidebar and the `<main>` content area.
 * The sidebar can collapse, and becomes an overlay drawer when the shell is narrow.
 */
const AppShell: FC<TypeAppShell> = ({
  children,
  sidebar,
  topbar,
  sidebarAs: SidebarTag = "nav",
  sidebarLabel = "Sidebar",
  sidebarWidth,
  collapsible = false,
  sidebarOpen,
  defaultSidebarOpen = true,
  onSidebarOpenChange,
  overlayBreakpoint = 768,
  toggleLabel = "Toggle sidebar",
  className,
  mainClassName,
  style,
}) => {
  const id = useId();
  const sidebarId = `${id}-sidebar`;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const sidebarRef = useRef<HTMLElement | null>(null);
  const toggleRef = useRef<HTMLButtonElement | null>(null);
  const [narrow, setNarrow] = useState(false);
  const [wideOpen, setWideOpen] = useState(defaultSidebarOpen);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const focusOnOpen = useRef(false);

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const update = () => setNarrow(el.getBoundingClientRect().width < overlayBreakpoint);
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [overlayBreakpoint]);

  // Leaving the narrow layout closes the drawer so it does not reopen unexpectedly later.
  useEffect(() => {
    if (!narrow) setDrawerOpen(false);
  }, [narrow]);

  const open = sidebarOpen ?? (narrow ? drawerOpen : wideOpen);
  const hasSidebar = sidebar !== undefined && sidebar !== null;
  const showToggle = hasSidebar && (collapsible || narrow);
  const isDrawer = narrow && hasSidebar;

  const setOpen = useCallback(
    (next: boolean) => {
      if (narrow) setDrawerOpen(next);
      else setWideOpen(next);
      onSidebarOpenChange?.(next);
    },
    [narrow, onSidebarOpenChange]
  );

  const toggle = () => {
    focusOnOpen.current = !open && narrow;
    setOpen(!open);
  };

  const closeDrawer = () => {
    setOpen(false);
    toggleRef.current?.focus();
  };

  // Move focus into the drawer when the user opens it.
  useEffect(() => {
    if (open && isDrawer && focusOnOpen.current) {
      focusOnOpen.current = false;
      sidebarRef.current?.focus();
    }
  }, [open, isDrawer]);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && isDrawer && open) {
      e.stopPropagation();
      closeDrawer();
    }
  };

  const width = typeof sidebarWidth === "number" ? `${sidebarWidth}px` : sidebarWidth;

  return (
    <div
      ref={rootRef}
      className={cx(styles.shell, isDrawer && styles.narrow, className)}
      style={{ ...(width && ({ "--app-shell-sidebar-w": width } as CSSProperties)), ...style }}
      onKeyDown={handleKeyDown}
    >
      {(topbar || showToggle) && (
        <header className={styles.topbar}>
          {showToggle && (
            <button
              ref={toggleRef}
              type="button"
              className={styles.toggle}
              aria-label={toggleLabel}
              aria-expanded={open}
              aria-controls={sidebarId}
              onClick={toggle}
            >
              <Icon name="list" size={18} />
            </button>
          )}
          <div className={styles.topbarContent}>{topbar}</div>
        </header>
      )}
      <div className={styles.body}>
        {hasSidebar && (
          <SidebarTag
            ref={sidebarRef as never}
            id={sidebarId}
            aria-label={SidebarTag === "div" ? undefined : sidebarLabel}
            className={styles.sidebar}
            hidden={!open}
            tabIndex={-1}
          >
            {sidebar}
          </SidebarTag>
        )}
        {isDrawer && open && (
          <div className={styles.backdrop} aria-hidden="true" onClick={closeDrawer} />
        )}
        <main className={cx(styles.main, mainClassName)}>{children}</main>
      </div>
    </div>
  );
};

export default AppShell;
