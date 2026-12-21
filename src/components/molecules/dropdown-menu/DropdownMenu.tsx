import {
  cloneElement,
  FC,
  isValidElement,
  KeyboardEvent,
  MouseEvent as ReactMouseEvent,
  ReactElement,
  ReactNode,
  RefObject,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import useAdaptivePosition, {
  Placement,
  useAutoUpdatePosition,
} from "@custom-hooks/useAdaptivePosition";
import useEscapeKey from "@custom-hooks/useEscapeKey";
import { cx } from "@utils/cx";
import { IconName } from "@utils/iconList";
import Icon from "@atoms/icon/Icon";
import Portal from "@atoms/portal/Portal";
import styles from "./DropdownMenu.module.scss";

export type TypeMenuEntry =
  | {
      type?: "item";
      label: ReactNode;
      /** Plain text for type-ahead when `label` is not a string. */
      textValue?: string;
      icon?: IconName;
      /** Keyboard hint shown on the right, e.g. "⌘D". */
      shortcut?: string;
      description?: ReactNode;
      danger?: boolean;
      disabled?: boolean;
      onSelect?: () => void;
    }
  | {
      type: "checkbox";
      label: ReactNode;
      textValue?: string;
      checked: boolean;
      disabled?: boolean;
      onCheckedChange?: (checked: boolean) => void;
    }
  | {
      type: "submenu";
      label: ReactNode;
      textValue?: string;
      icon?: IconName;
      disabled?: boolean;
      items: TypeMenuEntry[];
    }
  | { type: "separator" }
  | { type: "label"; label: ReactNode };

export type TypeDropdownMenu = {
  /** The trigger, usually a <Button>. It gets aria-haspopup / aria-expanded. */
  children: ReactNode;
  items: TypeMenuEntry[];
  placement?: Placement;
  /** Accessible name of the menu (defaults to the trigger's name via aria-labelledby). */
  "aria-label"?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Keep the menu open after an item is chosen (checkbox items never close it). */
  keepOpenOnSelect?: boolean;
  /** Minimum width of the menu (px). The menu is never narrower than the trigger. */
  minWidth?: number;
  className?: string;
};

const textOf = (entry: TypeMenuEntry) =>
  "textValue" in entry && entry.textValue
    ? entry.textValue
    : "label" in entry && typeof entry.label === "string"
      ? entry.label
      : "";

const isFocusableEntry = (entry: TypeMenuEntry) =>
  entry.type !== "separator" && entry.type !== "label" && !("disabled" in entry && entry.disabled);

type MenuListProps = {
  items: TypeMenuEntry[];
  anchorRef: RefObject<HTMLElement | null>;
  placement: Placement;
  labelledBy?: string;
  ariaLabel?: string;
  minWidth?: number;
  matchAnchor?: boolean;
  className?: string;
  /** Focus the first ("first") or last ("last") item when shown. */
  initialFocus: "first" | "last" | "none";
  onClose: (reason: "select" | "escape" | "tab" | "outside" | "left") => void;
  keepOpenOnSelect?: boolean;
  menuId?: string;
  isSubmenu?: boolean;
  /** Elements that count as "inside" for outside clicks (the trigger). */
  insideRefs?: RefObject<HTMLElement | null>[];
};

/** The popup list itself; used by the dropdown, its submenus and the context menu. */
export const MenuList: FC<MenuListProps> = ({
  items,
  anchorRef,
  placement,
  labelledBy,
  ariaLabel,
  minWidth = 180,
  matchAnchor = false,
  className,
  initialFocus,
  onClose,
  keepOpenOnSelect,
  menuId,
  isSubmenu = false,
  insideRefs = [],
}) => {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [openSub, setOpenSub] = useState<number | null>(null);
  const [subFocus, setSubFocus] = useState<"first" | "none">("none");
  const itemRefs = useRef<(HTMLElement | null)[]>([]);
  const subAnchorRef = useRef<HTMLElement | null>(null);
  const typeahead = useRef({ text: "", at: 0 });

  const { targetPosition, calculatePosition } = useAdaptivePosition({
    containerRef: anchorRef,
    targetRef: menuRef,
    initialPlacement: placement,
  });
  useLayoutEffect(() => calculatePosition(), [calculatePosition]);
  useAutoUpdatePosition(true, anchorRef, calculatePosition, menuRef);

  const focusables = () =>
    items.map((e, i) => (isFocusableEntry(e) ? i : -1)).filter((i) => i >= 0);

  const focusIndex = (i: number) => itemRefs.current[i]?.focus();

  // Move focus in once the list is positioned (a still-hidden element cannot take focus).
  const positioned = !!targetPosition;
  const focusedOnce = useRef(false);
  useEffect(() => {
    if (!positioned || focusedOnce.current) return;
    focusedOnce.current = true;
    const list = focusables();
    if (!list.length) {
      menuRef.current?.focus();
      return;
    }
    if (initialFocus === "first") focusIndex(list[0]);
    else if (initialFocus === "last") focusIndex(list[list.length - 1]);
    else menuRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [positioned]);

  // Escape closes the innermost open list only.
  useEscapeKey(openSub === null, () => onClose("escape"));

  const currentIndex = () =>
    itemRefs.current.findIndex((el) => el && el === document.activeElement);

  const activate = (index: number) => {
    const entry = items[index];
    if (!entry || !isFocusableEntry(entry)) return;
    if (entry.type === "submenu") {
      subAnchorRef.current = itemRefs.current[index];
      setSubFocus("first");
      setOpenSub(index);
      return;
    }
    if (entry.type === "checkbox") {
      entry.onCheckedChange?.(!entry.checked);
      return;
    }
    if (entry.type === undefined || entry.type === "item") {
      entry.onSelect?.();
      if (!keepOpenOnSelect) onClose("select");
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // Submenus render in their own portal but React still bubbles their events through
    // this list: each list handles only keys pressed inside itself.
    if (!menuRef.current?.contains(e.target as Node)) return;
    // Escape and Tab must still reach the document-level handlers (overlay stack).
    if (e.key !== "Escape" && e.key !== "Tab") e.stopPropagation();
    const list = focusables();
    const pos = list.indexOf(currentIndex());
    // Submenus open toward the inline end: ArrowLeft in right-to-left layouts.
    const rtl = !!menuRef.current && getComputedStyle(menuRef.current).direction === "rtl";
    const openKey = rtl ? "ArrowLeft" : "ArrowRight";
    const closeKey = rtl ? "ArrowRight" : "ArrowLeft";
    if (e.key === openKey) {
      const i = currentIndex();
      if (items[i]?.type === "submenu") {
        e.preventDefault();
        activate(i);
      }
      return;
    }
    if (e.key === closeKey) {
      if (isSubmenu) {
        e.preventDefault();
        onClose("left");
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        focusIndex(list[(pos + 1 + list.length) % list.length]);
        return;
      case "ArrowUp":
        e.preventDefault();
        focusIndex(list[(pos - 1 + list.length * 2) % list.length]);
        return;
      case "Home":
        e.preventDefault();
        focusIndex(list[0]);
        return;
      case "End":
        e.preventDefault();
        focusIndex(list[list.length - 1]);
        return;
      case "Enter":
      case " ":
        e.preventDefault();
        if (pos >= 0) activate(list[pos]);
        return;
      case "Tab":
        onClose("tab");
        return;
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          const now = Date.now();
          const t = typeahead.current;
          t.text = now - t.at > 600 ? e.key.toLowerCase() : t.text + e.key.toLowerCase();
          t.at = now;
          const order = [...list.slice(pos + 1), ...list.slice(0, pos + 1)];
          const hit = order.find((i) => textOf(items[i]).toLowerCase().startsWith(t.text));
          if (hit !== undefined) focusIndex(hit);
        }
    }
  };

  const handleOutside = useCallback(
    (event?: MouseEvent) => {
      const target = event?.target as Node | undefined;
      if (target && insideRefs.some((r) => r.current?.contains(target))) return;
      // Clicks in an open submenu are inside the menu.
      if (target instanceof Element && target.closest("[data-menu]")) return;
      onClose("outside");
    },
    [insideRefs, onClose]
  );

  const anchorWidth = matchAnchor ? anchorRef.current?.getBoundingClientRect().width : undefined;

  return (
    <Portal
      className={styles.portal}
      onClickOutside={isSubmenu ? undefined : handleOutside}
      additionalRefs={[menuRef, ...insideRefs]}
    >
      <div
        ref={menuRef}
        id={menuId}
        role="menu"
        tabIndex={-1}
        aria-labelledby={ariaLabel ? undefined : labelledBy}
        aria-label={ariaLabel}
        aria-orientation="vertical"
        className={cx(styles.menu, className)}
        style={{
          minWidth: Math.max(minWidth, anchorWidth ?? 0),
          ...(targetPosition ?? { visibility: "hidden" }),
        }}
        onKeyDown={onKeyDown}
        data-menu=""
      >
        {items.map((entry, index) => {
          if (entry.type === "separator") {
            return <div key={index} role="separator" className={styles.separator} />;
          }
          if (entry.type === "label") {
            return (
              <div key={index} className={styles.groupLabel} role="presentation">
                {entry.label}
              </div>
            );
          }
          const disabled = !!entry.disabled;
          const isCheckbox = entry.type === "checkbox";
          const isSub = entry.type === "submenu";
          const danger = (entry.type === undefined || entry.type === "item") && entry.danger;
          const icon = "icon" in entry ? entry.icon : undefined;
          return (
            <div
              key={index}
              ref={(el) => {
                itemRefs.current[index] = el;
              }}
              role={isCheckbox ? "menuitemcheckbox" : "menuitem"}
              aria-checked={isCheckbox ? entry.checked : undefined}
              aria-disabled={disabled || undefined}
              aria-haspopup={isSub ? "menu" : undefined}
              aria-expanded={isSub ? openSub === index : undefined}
              tabIndex={-1}
              className={cx(
                styles.item,
                danger && styles.danger,
                disabled && styles.disabled,
                isSub && openSub === index && styles.subOpen
              )}
              onClick={(e) => {
                e.stopPropagation();
                if (!disabled) activate(index);
              }}
              onPointerMove={(e) => {
                e.stopPropagation();
                if (disabled) return;
                if (document.activeElement !== e.currentTarget) e.currentTarget.focus();
                if (isSub && openSub !== index) {
                  subAnchorRef.current = itemRefs.current[index];
                  setSubFocus("none");
                  setOpenSub(index);
                } else if (!isSub && openSub !== null) setOpenSub(null);
              }}
            >
              <span className={styles.lead} aria-hidden="true">
                {isCheckbox ? (
                  entry.checked && <Icon name="check" size={14} />
                ) : icon ? (
                  <Icon name={icon} size={14} />
                ) : null}
              </span>
              <span className={styles.text}>
                <span className={styles.labelText}>{entry.label}</span>
                {"description" in entry && entry.description && (
                  <span className={styles.description}>{entry.description}</span>
                )}
              </span>
              {"shortcut" in entry && entry.shortcut && (
                <kbd className={styles.shortcut}>{entry.shortcut}</kbd>
              )}
              {isSub && <Icon name="chevronRight" size={14} className={styles.chevron} />}
              {isSub && openSub === index && (
                <MenuList
                  items={entry.items}
                  anchorRef={subAnchorRef}
                  placement={
                    menuRef.current && getComputedStyle(menuRef.current).direction === "rtl"
                      ? "leftStart"
                      : "rightStart"
                  }
                  ariaLabel={textOf(entry) || undefined}
                  minWidth={160}
                  initialFocus={subFocus}
                  keepOpenOnSelect={keepOpenOnSelect}
                  isSubmenu
                  onClose={(reason) => {
                    setOpenSub(null);
                    if (reason === "left" || reason === "escape") focusIndex(index);
                    else onClose(reason);
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
    </Portal>
  );
};

/** A button that opens a menu of actions (WAI-ARIA menu button pattern). */
const DropdownMenu: FC<TypeDropdownMenu> = ({
  children,
  items,
  placement = "bottomStart",
  "aria-label": ariaLabel,
  open,
  onOpenChange,
  keepOpenOnSelect = false,
  minWidth = 180,
  className,
}) => {
  const id = useId();
  const triggerId = `${id}-trigger`;
  const menuId = `${id}-menu`;
  const anchorRef = useRef<HTMLSpanElement | null>(null);
  const [internalOpen, setInternalOpen] = useState(false);
  const [initialFocus, setInitialFocus] = useState<"first" | "last" | "none">("first");
  const isControlled = open !== undefined;
  const isOpen = isControlled ? !!open : internalOpen;

  const setOpen = (next: boolean) => {
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  const focusTrigger = () =>
    anchorRef.current?.querySelector<HTMLElement>("button, [tabindex], a[href]")?.focus();

  const trigger = isValidElement(children)
    ? cloneElement(children as ReactElement<Record<string, unknown>>, {
        id: (children.props as { id?: string }).id ?? triggerId,
        "aria-haspopup": "menu",
        "aria-expanded": isOpen,
        "aria-controls": isOpen ? menuId : undefined,
        onClick: (e: ReactMouseEvent) => {
          (children.props as { onClick?: (e: ReactMouseEvent) => void }).onClick?.(e);
          // Keyboard Enter/Space also fire click: focus the first item in that case.
          setInitialFocus(e.detail === 0 ? "first" : "none");
          setOpen(!isOpen);
        },
        onKeyDown: (e: KeyboardEvent) => {
          (children.props as { onKeyDown?: (e: KeyboardEvent) => void }).onKeyDown?.(e);
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setInitialFocus(e.key === "ArrowDown" ? "first" : "last");
            setOpen(true);
          }
        },
      })
    : children;

  const labelledBy =
    (isValidElement(children) && (children.props as { id?: string }).id) || triggerId;

  return (
    <>
      <span ref={anchorRef} className={styles.anchor}>
        {trigger}
      </span>
      {isOpen && (
        <MenuList
          items={items}
          anchorRef={anchorRef}
          placement={placement}
          labelledBy={labelledBy}
          ariaLabel={ariaLabel}
          minWidth={minWidth}
          matchAnchor
          className={className}
          initialFocus={initialFocus}
          keepOpenOnSelect={keepOpenOnSelect}
          menuId={menuId}
          insideRefs={[anchorRef]}
          onClose={(reason) => {
            setOpen(false);
            if (reason !== "outside" && reason !== "tab") focusTrigger();
          }}
        />
      )}
    </>
  );
};

export default DropdownMenu;

export type TypeContextMenu = {
  /** The area that opens the menu on right-click (or Shift+F10 / the Menu key). */
  children: ReactNode;
  items: TypeMenuEntry[];
  "aria-label"?: string;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

/** Opens a menu at the pointer on right-click. */
export const ContextMenu: FC<TypeContextMenu> = ({
  children,
  items,
  "aria-label": ariaLabel = "Actions",
  onOpenChange,
  className,
}) => {
  const areaRef = useRef<HTMLDivElement | null>(null);
  const pointRef = useRef<HTMLSpanElement | null>(null);
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);

  const openAt = (x: number, y: number) => {
    setPoint({ x, y });
    onOpenChange?.(true);
  };

  return (
    <div
      ref={areaRef}
      className={styles.contextArea}
      onContextMenu={(e) => {
        e.preventDefault();
        openAt(e.clientX, e.clientY);
      }}
      onKeyDown={(e) => {
        if ((e.shiftKey && e.key === "F10") || e.key === "ContextMenu") {
          e.preventDefault();
          const r = (e.target as HTMLElement).getBoundingClientRect();
          openAt(r.left, r.bottom);
        }
      }}
    >
      {children}
      {point && (
        <>
          {/* A zero-size anchor at the pointer for the positioning hook. */}
          <span
            ref={pointRef}
            className={styles.point}
            style={{ left: point.x, top: point.y }}
            aria-hidden="true"
          />
          <MenuList
            items={items}
            anchorRef={pointRef}
            placement="bottomStart"
            ariaLabel={ariaLabel}
            className={className}
            initialFocus="first"
            onClose={() => {
              setPoint(null);
              onOpenChange?.(false);
            }}
          />
        </>
      )}
    </div>
  );
};
