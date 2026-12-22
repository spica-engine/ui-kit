import {
  cloneElement,
  FC,
  isValidElement,
  ReactElement,
  ReactNode,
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
import Portal from "../portal/Portal";
import styles from "./Tooltip.module.scss";

export type TypeTooltip = {
  /** Text (or small content) shown in the tooltip. Nothing renders when empty. */
  content: ReactNode;
  /** The trigger. A single element gets `aria-describedby` pointing at the tooltip. */
  children: ReactNode;
  placement?: Placement;
  /** Delay before showing on hover, in ms. Keyboard focus shows it immediately. */
  openDelay?: number;
  /** Delay before hiding after the pointer leaves, in ms. */
  closeDelay?: number;
  /** Only show when the trigger's text is cut off (ellipsis), e.g. for truncated labels. */
  truncatedOnly?: boolean;
  disabled?: boolean;
  /** Controlled visibility. Leave unset to let hover and focus drive it. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Maximum width of the bubble before the text wraps (px). */
  maxWidth?: number;
  className?: string;
  /** Class of the wrapper around the trigger. */
  triggerClassName?: string;
};

/** True when the element, or any element inside it, is narrower than its content. */
const isTruncated = (root: HTMLElement | null) => {
  if (!root) return false;
  const nodes = [root, ...Array.from(root.querySelectorAll<HTMLElement>("*"))];
  return nodes.some(
    (el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1
  );
};

const Tooltip: FC<TypeTooltip> = ({
  content,
  children,
  placement = "top",
  openDelay = 400,
  closeDelay = 80,
  truncatedOnly = false,
  disabled = false,
  open,
  onOpenChange,
  maxWidth = 260,
  className,
  triggerClassName,
}) => {
  const id = useId();
  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = open !== undefined;
  const hasContent = content !== undefined && content !== null && content !== "" && content !== false;
  const isOpen = !disabled && hasContent && (isControlled ? !!open : internalOpen);

  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const setOpen = useCallback(
    (next: boolean) => {
      if (next && truncatedOnly && !isTruncated(triggerRef.current)) return;
      if (!isControlled) setInternalOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange, truncatedOnly]
  );

  const show = (delay: number) => {
    clearTimer();
    if (disabled || !hasContent) return;
    if (delay <= 0) setOpen(true);
    else timer.current = setTimeout(() => setOpen(true), delay);
  };

  const hide = (delay: number) => {
    clearTimer();
    if (delay <= 0) setOpen(false);
    else timer.current = setTimeout(() => setOpen(false), delay);
  };

  useEffect(() => clearTimer, []);

  // Escape dismisses the tooltip (WCAG 1.4.13) without closing the dialog it sits in.
  useEscapeKey(isOpen, () => hide(0));

  const { targetPosition, calculatePosition } = useAdaptivePosition({
    containerRef: triggerRef,
    targetRef: bubbleRef,
    initialPlacement: placement,
  });

  useLayoutEffect(() => {
    if (isOpen) calculatePosition();
  }, [isOpen, calculatePosition, content]);

  useAutoUpdatePosition(isOpen, triggerRef, calculatePosition, bubbleRef);

  const tooltipId = `${id}-tooltip`;
  const trigger =
    isValidElement(children) && isOpen
      ? cloneElement(children as ReactElement<Record<string, unknown>>, {
          "aria-describedby": cx(
            (children.props as Record<string, string | undefined>)["aria-describedby"],
            tooltipId
          ),
        })
      : children;

  return (
    <>
      <span
        ref={triggerRef}
        className={cx(styles.trigger, triggerClassName)}
        onPointerEnter={(e) => e.pointerType !== "touch" && show(openDelay)}
        onPointerLeave={() => hide(closeDelay)}
        onPointerDown={() => hide(0)}
        onFocus={(e) => {
          // Only keyboard focus: a mouse click on the trigger should not pop the tooltip.
          if ((e.target as HTMLElement).matches?.(":focus-visible")) show(0);
        }}
        onBlur={() => hide(0)}
      >
        {trigger}
      </span>
      {isOpen && (
        <Portal className={styles.portal}>
          <div
            ref={bubbleRef}
            id={tooltipId}
            role="tooltip"
            className={cx(styles.tooltip, className)}
            style={{ maxWidth, ...(targetPosition ?? { visibility: "hidden" }) }}
          >
            {content}
          </div>
        </Portal>
      )}
    </>
  );
};

export default Tooltip;
