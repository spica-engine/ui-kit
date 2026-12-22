import {
  cloneElement,
  FC,
  FocusEvent as ReactFocusEvent,
  isValidElement,
  KeyboardEvent as ReactKeyboardEvent,
  ReactElement,
  ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import useAdaptivePosition, { Placement, useAutoUpdatePosition } from "@custom-hooks/useAdaptivePosition";
import useEscapeKey from "@custom-hooks/useEscapeKey";
import Portal from "@atoms/portal/Portal";
import { cx } from "@utils/cx";
import styles from "./HoverCard.module.scss";

export type TypeHoverCard = {
  /** The trigger: a single focusable element, e.g. a link or button. */
  trigger: ReactElement;
  /** Rich preview content; may contain links and buttons. */
  content: ReactNode;
  /** Delay before opening on pointer hover, in ms. Keyboard focus opens at once. */
  openDelay?: number;
  /** Grace period before closing after the pointer leaves trigger or card, in ms. */
  closeDelay?: number;
  /** Preferred side; `Start`/`End` are logical and mirror in right-to-left layouts. */
  placement?: Placement;
  /** Controlled visibility. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  /** Accessible name of the card. Defaults to the trigger's own name (aria-labelledby). */
  "aria-label"?: string;
  /** Card width in px (it never exceeds the viewport). */
  width?: number;
  className?: string;
  triggerClassName?: string;
};

const TABBABLE =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

const tabbables = (root: ParentNode) =>
  Array.from(root.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (el) => el.tabIndex >= 0 && el.getClientRects().length > 0 && !el.closest("[inert]")
  );

/** Logical placements: in RTL, Start/End and left/right swap so the card follows the reading direction. */
const mirror = (placement: Placement): Placement => {
  const swapped = placement
    .replace("Start", "__S")
    .replace("End", "Start")
    .replace("__S", "End")
    .replace(/^left/, "__l")
    .replace(/^right/, "left")
    .replace(/^__l/, "right");
  return swapped as Placement;
};

/**
 * Rich preview shown on hover or keyboard focus of a trigger (e.g. a person card on a name link).
 *
 * Accessibility: this is NOT `role="tooltip"` — tooltips may only hold plain, non-interactive
 * text, while a hover card holds links and buttons. It is a non-modal `role="dialog"` named by
 * its trigger: it does not steal focus or trap it, and the trigger points to it with
 * `aria-details` while open. Keyboard users reach the content with Tab from the trigger (the card
 * is portalled, so focus is moved into it explicitly); Tab past the last item continues to the
 * element after the trigger, Shift+Tab from the first item returns to the trigger and Escape
 * closes the card (returning focus to the trigger when it was inside). Touch: a tap on the
 * trigger toggles the card instead of activating the trigger; a tap outside closes it.
 */
const HoverCard: FC<TypeHoverCard> = ({
  trigger,
  content,
  openDelay = 500,
  closeDelay = 300,
  placement = "bottomStart",
  open,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  "aria-label": ariaLabel,
  width = 300,
  className,
  triggerClassName,
}) => {
  const id = useId();
  const cardId = `${id}-card`;
  const wrapperRef = useRef<HTMLSpanElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastPointerType = useRef<string>("");
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [rtl, setRtl] = useState(false);
  const isControlled = open !== undefined;
  const isOpen = !disabled && (isControlled ? !!open : internalOpen);

  const triggerProps = (isValidElement(trigger) ? trigger.props : {}) as Record<string, unknown>;
  const triggerId = (triggerProps.id as string | undefined) ?? `${id}-trigger`;

  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) setInternalOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange]
  );

  const show = (delay: number) => {
    clearTimer();
    if (disabled || isOpen) return;
    if (delay <= 0) setOpen(true);
    else timer.current = setTimeout(() => setOpen(true), delay);
  };

  const hide = (delay: number) => {
    clearTimer();
    if (!isOpen) return;
    if (delay <= 0) setOpen(false);
    else timer.current = setTimeout(() => setOpen(false), delay);
  };

  useEffect(() => clearTimer, []);

  const triggerElement = () =>
    (wrapperRef.current?.querySelector<HTMLElement>(`#${CSS.escape(triggerId)}`) ??
      wrapperRef.current?.firstElementChild) as HTMLElement | null;

  const focusInside = () => !!cardRef.current?.contains(document.activeElement);

  useEscapeKey(isOpen, () => {
    const returnFocus = focusInside();
    hide(0);
    if (returnFocus) triggerElement()?.focus();
  });

  const resolvedPlacement = rtl ? mirror(placement) : placement;
  const { targetPosition, calculatePosition } = useAdaptivePosition({
    containerRef: wrapperRef,
    targetRef: cardRef,
    initialPlacement: resolvedPlacement,
  });

  // Re-checks the writing direction whenever the position is recalculated (it can change at runtime).
  const updatePosition = useCallback(() => {
    const isRtl = !!wrapperRef.current && getComputedStyle(wrapperRef.current).direction === "rtl";
    setRtl(isRtl);
    calculatePosition();
  }, [calculatePosition]);

  useLayoutEffect(() => {
    if (isOpen) updatePosition();
  }, [isOpen, updatePosition, content]);

  useAutoUpdatePosition(isOpen, wrapperRef, updatePosition, cardRef);

  /** Moves focus to the first tabbable element after the trigger, skipping the card. */
  const focusAfterTrigger = () => {
    const triggerEl = triggerElement();
    if (!triggerEl) return;
    const all = tabbables(document).filter((el) => !cardRef.current?.contains(el));
    const index = all.findIndex((el) => el === triggerEl || triggerEl.contains(el));
    const lastInTrigger = all.reduce((acc, el, i) => (wrapperRef.current?.contains(el) ? i : acc), index);
    const next = all[lastInTrigger + 1];
    if (next) next.focus();
    else triggerEl.blur();
  };

  const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLSpanElement>) => {
    if (event.key !== "Tab" || event.shiftKey || !isOpen || !cardRef.current) return;
    const first = tabbables(cardRef.current)[0];
    if (!first) return;
    event.preventDefault();
    first.focus();
  };

  const onCardKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab" || !cardRef.current) return;
    const items = tabbables(cardRef.current);
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === cardRef.current)) {
      event.preventDefault();
      triggerElement()?.focus();
    } else if (!event.shiftKey && (active === last || items.length === 0)) {
      event.preventDefault();
      hide(0);
      focusAfterTrigger();
    }
  };

  const isWithin = (node: EventTarget | null) =>
    node instanceof Node && (!!wrapperRef.current?.contains(node) || !!cardRef.current?.contains(node));

  const onFocusOut = (event: ReactFocusEvent) => {
    if (!isWithin(event.relatedTarget)) hide(0);
  };

  const clonedTrigger = isValidElement(trigger)
    ? cloneElement(trigger as ReactElement<Record<string, unknown>>, {
        id: triggerId,
        "aria-details": isOpen ? cx(triggerProps["aria-details"] as string | undefined, cardId) : triggerProps["aria-details"],
      })
    : trigger;

  return (
    <>
      <span
        ref={wrapperRef}
        className={cx(styles.trigger, triggerClassName)}
        onPointerEnter={(e) => {
          lastPointerType.current = e.pointerType;
          if (e.pointerType !== "touch") show(openDelay);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== "touch" && !focusInside()) hide(closeDelay);
        }}
        onPointerDown={(e) => {
          lastPointerType.current = e.pointerType;
        }}
        onPointerUp={(e) => {
          // Touch has no hover: the first tap previews, the next tap closes.
          if (e.pointerType !== "touch") return;
          if (isOpen) hide(0);
          else show(0);
        }}
        onClick={(e) => {
          // ...and the tap does not activate (navigate) the trigger.
          if (lastPointerType.current === "touch") e.preventDefault();
        }}
        onFocus={(e) => {
          // Keyboard focus only: a mouse click on the trigger must not pop the card.
          if ((e.target as HTMLElement).matches?.(":focus-visible")) show(0);
        }}
        onBlur={onFocusOut}
        onKeyDown={onTriggerKeyDown}
      >
        {clonedTrigger}
      </span>
      {isOpen && (
        <Portal
          className={styles.portal}
          onClickOutside={() => hide(0)}
          additionalRefs={[wrapperRef]}
        >
          <div
            ref={cardRef}
            id={cardId}
            role="dialog"
            aria-modal="false"
            aria-label={ariaLabel}
            aria-labelledby={ariaLabel ? undefined : triggerId}
            tabIndex={-1}
            className={cx(styles.card, className)}
            style={{ width, ...(targetPosition ?? { visibility: "hidden" }) }}
            onPointerEnter={clearTimer}
            onPointerLeave={(e) => {
              if (e.pointerType !== "touch" && !focusInside()) hide(closeDelay);
            }}
            onBlur={onFocusOut}
            onKeyDown={onCardKeyDown}
          >
            {content}
          </div>
        </Portal>
      )}
    </>
  );
};

export default HoverCard;
