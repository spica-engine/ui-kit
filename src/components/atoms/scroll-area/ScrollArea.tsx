import {
  CSSProperties,
  forwardRef,
  HTMLAttributes,
  ReactNode,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cx } from "@utils/cx";
import styles from "./ScrollArea.module.scss";

export type TypeScrollArea = {
  children: ReactNode;
  /**
   * Accessible name of the scroll region. A focusable scroll area needs this or
   * `aria-labelledby` (a warning is logged in development otherwise).
   */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  /** Make the viewport keyboard-focusable while it overflows (default true). */
  focusable?: boolean;
  /** Which axis scrolls (default "vertical"). */
  direction?: "vertical" | "horizontal" | "both";
  /** Max height of the viewport (number = px). */
  maxHeight?: number | string;
  /** Max width of the viewport (number = px). */
  maxWidth?: number | string;
  /** Fade shadows on edges that have more content (default true). */
  shadows?: boolean;
  className?: string;
  /** Class of the scrolling element. */
  viewportClassName?: string;
  style?: CSSProperties;
} & Omit<HTMLAttributes<HTMLDivElement>, "children" | "aria-label" | "aria-labelledby">;

type Edges = { top: boolean; bottom: boolean; left: boolean; right: boolean };
const NONE: Edges = { top: false, bottom: false, left: false, right: false };

const toCss = (v: number | string | undefined) => (typeof v === "number" ? `${v}px` : v);

/**
 * A scroll container with thin themed scrollbars and fade shadows on the edges that
 * hide more content. The viewport is focusable so keyboard users can scroll it.
 */
const ScrollArea = forwardRef<HTMLDivElement, TypeScrollArea>(function ScrollArea(
  {
    children,
    direction = "vertical",
    maxHeight,
    maxWidth,
    shadows = true,
    focusable = true,
    className,
    viewportClassName,
    style,
    onScroll,
    ...rest
  },
  ref
) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [edges, setEdges] = useState<Edges>(NONE);
  const [overflowing, setOverflowing] = useState(false);

  useImperativeHandle(ref, () => viewportRef.current as HTMLDivElement);

  const measure = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    const { scrollTop, scrollLeft, scrollHeight, scrollWidth, clientHeight, clientWidth } = el;
    const v = direction !== "horizontal";
    const h = direction !== "vertical";
    // 1px tolerance for fractional sizes at non-100% zoom.
    const next: Edges = {
      top: v && scrollTop > 1,
      bottom: v && scrollTop + clientHeight < scrollHeight - 1,
      left: h && Math.abs(scrollLeft) > 1,
      right: h && Math.abs(scrollLeft) + clientWidth < scrollWidth - 1,
    };
    setEdges((prev) =>
      prev.top === next.top &&
      prev.bottom === next.bottom &&
      prev.left === next.left &&
      prev.right === next.right
        ? prev
        : next
    );
    setOverflowing(
      (v && scrollHeight > clientHeight + 1) || (h && scrollWidth > clientWidth + 1)
    );
  }, [direction]);

  useLayoutEffect(() => {
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => measure());
    if (viewportRef.current) observer.observe(viewportRef.current);
    if (contentRef.current) observer.observe(contentRef.current);
    return () => observer.disconnect();
  }, [measure]);

  // Focusable only while there is something to scroll: no useless tab stop otherwise.
  const isFocusable = focusable && overflowing;
  const labelled = !!rest["aria-label"] || !!rest["aria-labelledby"];

  useEffect(() => {
    if (focusable && !labelled)
      console.warn("ScrollArea: pass `aria-label` or `aria-labelledby` (or `focusable={false}`).");
  }, [focusable, labelled]);

  return (
    <div
      className={cx(styles.root, className)}
      data-shadow-top={(shadows && edges.top) || undefined}
      data-shadow-bottom={(shadows && edges.bottom) || undefined}
      data-shadow-left={(shadows && edges.left) || undefined}
      data-shadow-right={(shadows && edges.right) || undefined}
      style={{ maxHeight: toCss(maxHeight), maxWidth: toCss(maxWidth), ...style }}
    >
      <div
        {...rest}
        ref={viewportRef}
        role={labelled ? "region" : undefined}
        tabIndex={isFocusable ? 0 : undefined}
        className={cx(styles.viewport, styles[direction], viewportClassName)}
        onScroll={(e) => {
          measure();
          onScroll?.(e);
        }}
      >
        <div ref={contentRef} className={styles.content}>
          {children}
        </div>
      </div>
      {shadows && (
        <>
          <span className={cx(styles.shadow, styles.top)} aria-hidden="true" />
          <span className={cx(styles.shadow, styles.bottom)} aria-hidden="true" />
          <span className={cx(styles.shadow, styles.left)} aria-hidden="true" />
          <span className={cx(styles.shadow, styles.right)} aria-hidden="true" />
        </>
      )}
    </div>
  );
});

export default ScrollArea;
