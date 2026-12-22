import { FC, KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { cx } from "@utils/cx";
import { MenuList, TypeMenuEntry } from "@molecules/dropdown-menu/DropdownMenu";
import styles from "./Menubar.module.scss";

export type TypeMenubarMenu = {
  label: string;
  items: TypeMenuEntry[];
  disabled?: boolean;
};

export type TypeMenubar = {
  menus: TypeMenubarMenu[];
  /** Accessible name of the bar (default "Menu bar"). */
  "aria-label"?: string;
  /** Keep a menu open after an item is chosen (checkbox items never close it). */
  keepOpenOnSelect?: boolean;
  /** Called when a menu opens (its index) or all menus close (null). */
  onOpenChange?: (index: number | null) => void;
  className?: string;
};

type Focus = "first" | "last" | "none";

/**
 * A desktop-application style menu bar (WAI-ARIA menubar): Left / Right move between the
 * top items (and switch the open menu), Down / Enter / Space open a menu, Escape returns
 * to the bar.
 */
const Menubar: FC<TypeMenubar> = ({
  menus,
  "aria-label": ariaLabel = "Menu bar",
  keepOpenOnSelect = false,
  onOpenChange,
  className,
}) => {
  const id = useId();
  const barRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const anchorRef = useRef<HTMLElement | null>(null);
  const [openIndex, setOpenIndexState] = useState<number | null>(null);
  const [initialFocus, setInitialFocus] = useState<Focus>("first");
  const openRef = useRef<number | null>(null);
  const [active, setActive] = useState(() =>
    Math.max(
      0,
      menus.findIndex((m) => !m.disabled)
    )
  );

  const enabled = menus.map((m, i) => (m.disabled ? -1 : i)).filter((i) => i >= 0);
  const tabStop = enabled.includes(active) ? active : enabled[0];
  const menuId = (i: number) => `${id}-menu-${i}`;
  const itemId = (i: number) => `${id}-item-${i}`;

  const setOpenIndex = (index: number | null) => {
    if (index !== null) anchorRef.current = itemRefs.current[index];
    if (index !== openRef.current) onOpenChange?.(index);
    openRef.current = index;
    setOpenIndexState(index);
  };

  const openMenu = (index: number, focus: Focus) => {
    setActive(index);
    setInitialFocus(focus);
    setOpenIndex(index);
  };

  const isRtl = () => !!barRef.current && getComputedStyle(barRef.current).direction === "rtl";

  /** The enabled item `delta` steps away from `from`, wrapping around. */
  const neighbour = (from: number, delta: number) => {
    if (!enabled.length) return from;
    const pos = enabled.indexOf(from);
    return enabled[(pos + delta + enabled.length) % enabled.length];
  };

  const focusItem = (index: number) => {
    setActive(index);
    itemRefs.current[index]?.focus();
  };

  // While a menu is open its list keeps focus and handles keys itself; Left / Right that
  // the list does not use (no submenu to open or close) switch to the neighbouring menu.
  useEffect(() => {
    if (openIndex === null) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const current = openRef.current;
      if (current === null) return;
      const focused = document.activeElement as HTMLElement | null;
      const list = focused?.closest<HTMLElement>("[data-menu]");
      if (!list || !document.getElementById(menuId(current))) return;
      const inSubmenu = list.id !== menuId(current);
      if (e.key === "ArrowRight" && focused?.getAttribute("aria-haspopup") === "menu") return;
      if (e.key === "ArrowLeft" && inSubmenu) return;
      e.preventDefault();
      e.stopPropagation();
      const forward = (e.key === "ArrowRight") !== isRtl();
      const next = neighbour(current, forward ? 1 : -1);
      openMenu(next, "first");
      itemRefs.current[next]?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    };
    // Capture phase: the list stops these keys from bubbling.
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openIndex === null, menus]);

  const onItemKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    switch (e.key) {
      case "ArrowRight":
      case "ArrowLeft": {
        e.preventDefault();
        const forward = (e.key === "ArrowRight") !== isRtl();
        focusItem(neighbour(index, forward ? 1 : -1));
        return;
      }
      case "Home":
        e.preventDefault();
        focusItem(enabled[0]);
        return;
      case "End":
        e.preventDefault();
        focusItem(enabled[enabled.length - 1]);
        return;
      case "ArrowDown":
      case "Enter":
      case " ":
        e.preventDefault();
        openMenu(index, "first");
        return;
      case "ArrowUp":
        e.preventDefault();
        openMenu(index, "last");
    }
  };

  return (
    <div
      ref={barRef}
      role="menubar"
      aria-label={ariaLabel}
      aria-orientation="horizontal"
      className={cx(styles.menubar, className)}
    >
      {menus.map((menu, index) => {
        const isOpen = openIndex === index;
        return (
          <button
            key={index}
            ref={(el) => {
              itemRefs.current[index] = el;
            }}
            id={itemId(index)}
            type="button"
            role="menuitem"
            aria-haspopup="menu"
            aria-expanded={isOpen}
            aria-controls={isOpen ? menuId(index) : undefined}
            aria-disabled={menu.disabled || undefined}
            tabIndex={index === tabStop ? 0 : -1}
            className={cx(styles.item, isOpen && styles.open, menu.disabled && styles.disabled)}
            onClick={(e) => {
              if (menu.disabled) return;
              if (isOpen) {
                setOpenIndex(null);
                setActive(index);
                return;
              }
              // Keyboard activation also fires click (detail 0): focus the first item then.
              openMenu(index, e.detail === 0 ? "first" : "none");
            }}
            onPointerEnter={(e) => {
              // Pointer users switch menus by moving across the bar while one is open.
              if (e.pointerType !== "mouse" || menu.disabled) return;
              if (openIndex !== null && openIndex !== index) {
                openMenu(index, "none");
                e.currentTarget.focus();
              }
            }}
            onKeyDown={(e) => !menu.disabled && onItemKeyDown(e, index)}
            onFocus={() => setActive(index)}
          >
            <span className={styles.label}>{menu.label}</span>
          </button>
        );
      })}
      {openIndex !== null && menus[openIndex] && (
        <MenuList
          key={openIndex}
          items={menus[openIndex].items}
          anchorRef={anchorRef}
          placement="bottomStart"
          labelledBy={itemId(openIndex)}
          minWidth={200}
          initialFocus={initialFocus}
          keepOpenOnSelect={keepOpenOnSelect}
          menuId={menuId(openIndex)}
          insideRefs={[barRef]}
          onClose={(reason) => {
            const index = openIndex;
            setOpenIndex(null);
            // Return to the bar, except when the user clicked elsewhere. On Tab, focusing the
            // bar item first lets the browser continue to the element after the menubar.
            if (reason !== "outside") focusItem(index);
          }}
        />
      )}
    </div>
  );
};

export default Menubar;
