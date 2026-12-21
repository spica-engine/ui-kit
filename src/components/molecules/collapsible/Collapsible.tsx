import {
  cloneElement,
  FC,
  isValidElement,
  MouseEvent as ReactMouseEvent,
  ReactElement,
  ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import Icon from "@atoms/icon/Icon";
import { cx } from "@utils/cx";
import styles from "./Collapsible.module.scss";

/** Props a custom trigger must spread on its button to stay accessible. */
export type CollapsibleTriggerProps = {
  id: string;
  type: "button";
  "aria-expanded": boolean;
  "aria-controls": string;
  disabled?: boolean;
  onClick: (event: ReactMouseEvent<HTMLElement>) => void;
};

export type TypeCollapsible = {
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Text of the default trigger button (rendered with a chevron). */
  label?: ReactNode;
  /**
   * Custom trigger. An element (ideally a `<button>`) is cloned with `aria-expanded`,
   * `aria-controls` and `onClick`; a function receives those props to spread itself.
   */
  trigger?: ReactElement | ((props: CollapsibleTriggerProps & { open: boolean }) => ReactNode);
  /** The region shown when open. */
  children: ReactNode;
  /** Remove the content from the DOM while closed (after the closing animation). */
  unmountWhenClosed?: boolean;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
  contentClassName?: string;
  /** Id of the content region (generated when omitted). */
  id?: string;
};

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A single show/hide region (WAI-ARIA disclosure pattern). For a group of sections use Accordion.
 * The height animates with the CSS grid `0fr → 1fr` trick; closed content is `visibility: hidden`
 * so it is neither focusable nor read by screen readers.
 */
const Collapsible: FC<TypeCollapsible> = ({
  open,
  defaultOpen = false,
  onOpenChange,
  label,
  trigger,
  children,
  unmountWhenClosed = false,
  disabled = false,
  className,
  triggerClassName,
  contentClassName,
  id,
}) => {
  const generatedId = useId();
  const contentId = id ?? `${generatedId}-content`;
  const triggerId = `${generatedId}-trigger`;
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? !!open : internalOpen;
  // Whether the children are mounted (only differs from isOpen with unmountWhenClosed).
  const [mounted, setMounted] = useState(isOpen);
  const unmountTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) setInternalOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange]
  );

  useEffect(() => {
    if (unmountTimer.current) clearTimeout(unmountTimer.current);
    if (isOpen) {
      setMounted(true);
      return;
    }
    if (!unmountWhenClosed) return;
    if (prefersReducedMotion()) {
      setMounted(false);
      return;
    }
    // Fallback in case `transitionend` never fires (e.g. the element is hidden).
    unmountTimer.current = setTimeout(() => setMounted(false), 500);
    return () => {
      if (unmountTimer.current) clearTimeout(unmountTimer.current);
    };
  }, [isOpen, unmountWhenClosed]);

  const toggle = (event: ReactMouseEvent<HTMLElement>) => {
    if (disabled || event.defaultPrevented) return;
    setOpen(!isOpen);
  };

  const triggerProps: CollapsibleTriggerProps = {
    id: triggerId,
    type: "button",
    "aria-expanded": isOpen,
    "aria-controls": contentId,
    disabled: disabled || undefined,
    onClick: toggle,
  };

  let triggerNode: ReactNode;
  if (typeof trigger === "function") {
    triggerNode = trigger({ ...triggerProps, open: isOpen });
  } else if (isValidElement(trigger)) {
    const own = trigger.props as Record<string, unknown>;
    triggerNode = cloneElement(trigger as ReactElement<Record<string, unknown>>, {
      ...triggerProps,
      id: (own.id as string | undefined) ?? triggerId,
      onClick: (event: ReactMouseEvent<HTMLElement>) => {
        (own.onClick as ((e: ReactMouseEvent<HTMLElement>) => void) | undefined)?.(event);
        toggle(event);
      },
    });
  } else {
    triggerNode = (
      <button {...triggerProps} className={cx(styles.trigger, triggerClassName)}>
        <Icon name="chevronDown" size="sm" className={styles.chevron} />
        <span className={styles.label}>{label}</span>
      </button>
    );
  }

  const showContent = !unmountWhenClosed || mounted || isOpen;

  return (
    <div className={cx(styles.collapsible, isOpen && styles.open, className)} data-state={isOpen ? "open" : "closed"}>
      {triggerNode}
      <div
        id={contentId}
        className={styles.region}
        onTransitionEnd={(e) => {
          if (e.target === e.currentTarget && !isOpen && unmountWhenClosed) setMounted(false);
        }}
      >
        <div className={styles.inner}>
          {showContent && <div className={cx(styles.content, contentClassName)}>{children}</div>}
        </div>
      </div>
    </div>
  );
};

export default Collapsible;
