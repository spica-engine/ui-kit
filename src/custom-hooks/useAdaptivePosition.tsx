import { useState, useCallback, useEffect, RefObject } from "react";

export type Placement =
  | "topStart"
  | "top"
  | "topEnd"
  | "rightStart"
  | "right"
  | "rightEnd"
  | "bottomStart"
  | "bottom"
  | "bottomEnd"
  | "leftStart"
  | "left"
  | "leftEnd";

type AdaptivePositionProps = {
  containerRef: RefObject<HTMLElement | null>;
  targetRef: RefObject<HTMLElement | null>;
  initialPlacement?: Placement;
  /** Also return `width` equal to the container (trigger) width — for dropdowns. */
  matchWidth?: boolean;
};

type PositionStyle = {
  top?: number;
  left?: number;
  right?: number;
  bottom?: number;
  width?: number;
};

const samePosition = (a: PositionStyle | null, b: PositionStyle | null) =>
  !!a &&
  !!b &&
  a.top === b.top &&
  a.left === b.left &&
  a.width === b.width;

const useAdaptivePosition = ({
  containerRef,
  targetRef,
  initialPlacement = "bottom",
  matchWidth = false,
}: AdaptivePositionProps) => {
  const [targetPosition, setTargetPosition] = useState<PositionStyle | null>(null);
  const GAP = 4;
  const calculatePosition = useCallback(() => {
    if (!containerRef.current || !targetRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const targetHeight = targetRef.current.offsetHeight;
    const targetWidth = targetRef.current.offsetWidth;
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;

    const topGap = rect.top - targetHeight - GAP;
    const bottomGap = rect.bottom + GAP;
    const leftGap = rect.left - targetWidth - GAP;
    const rightGap = rect.right + GAP;

    const placements: Record<Placement, PositionStyle> = {
      topStart: {
        top: topGap,
        left: rect.left,
        bottom: rect.top,
        right: rect.left + targetWidth,
      },
      top: {
        top: topGap,
        left: rect.left + rect.width / 2 - targetWidth / 2,
        bottom: rect.top,
        right: rect.left + rect.width / 2 + targetWidth / 2,
      },
      topEnd: {
        top: topGap,
        left: rect.right - targetWidth,
        bottom: rect.top,
        right: rect.right,
      },
      rightStart: {
        top: rect.top,
        left: rightGap,
        bottom: rect.top + targetHeight,
        right: rect.right + targetWidth,
      },
      right: {
        top: rect.top + rect.height / 2 - targetHeight / 2,
        left: rightGap,
        bottom: rect.top + rect.height / 2 + targetHeight / 2,
        right: rect.right + targetWidth,
      },
      rightEnd: {
        top: rect.bottom - targetHeight,
        left: rightGap,
        bottom: rect.bottom,
        right: rect.right + targetWidth,
      },
      bottomStart: {
        top: bottomGap,
        left: rect.left,
        bottom: rect.bottom + targetHeight,
        right: rect.left + targetWidth,
      },
      bottom: {
        top: bottomGap,
        left: rect.left + rect.width / 2 - targetWidth / 2,
        bottom: rect.bottom + targetHeight,
        right: rect.left + rect.width / 2 + targetWidth / 2,
      },
      bottomEnd: {
        top: bottomGap,
        left: rect.right - targetWidth,
        bottom: rect.bottom + targetHeight,
        right: rect.right,
      },
      leftStart: {
        top: rect.top,
        left: leftGap,
        bottom: rect.top + targetHeight,
        right: rect.left,
      },
      left: {
        top: rect.top + rect.height / 2 - targetHeight / 2,
        left: leftGap,
        bottom: rect.top + rect.height / 2 + targetHeight / 2,
        right: rect.left,
      },
      leftEnd: {
        top: rect.bottom - targetHeight,
        left: leftGap,
        bottom: rect.bottom,
        right: rect.left,
      },
    };

    const checkPositionFit = (position: PositionStyle): boolean => {
      const { top, left, bottom, right } = position;
      const fitsVertically =
        (top === undefined || top >= 0) && (bottom === undefined || bottom <= viewportHeight);

      const fitsHorizontally =
        (left === undefined || left >= 0) && (right === undefined || right <= viewportWidth);

      return fitsVertically && fitsHorizontally;
    };

    const getBestPlacement = (): Placement => {
      const alternativePlacements: Record<Placement, Placement[]> = {
        top: ["topStart", "topEnd", "bottom", "bottomStart", "bottomEnd"],
        bottom: ["bottomStart", "bottomEnd", "top", "topStart", "topEnd"],
        left: ["leftStart", "leftEnd", "right", "rightStart", "rightEnd"],
        right: ["rightStart", "rightEnd", "left", "leftStart", "leftEnd"],
        topStart: ["top", "topEnd", "bottom", "bottomStart", "bottomEnd"],
        topEnd: ["bottom", "bottomEnd", "top", "topStart", "topEnd"],
        rightStart: ["right", "rightEnd", "left", "leftStart", "leftEnd"],
        rightEnd: ["right", "rightStart", "left", "leftStart", "leftEnd"],
        bottomStart: ["bottom", "bottomEnd", "top", "topStart", "topEnd"],
        bottomEnd: ["bottom", "bottomStart", "top", "topStart", "topEnd"],
        leftStart: ["left", "leftEnd", "right", "rightStart", "rightEnd"],
        leftEnd: ["left", "leftStart", "right", "rightStart", "rightEnd"],
      };

      if (checkPositionFit(placements[initialPlacement])) {
        return initialPlacement;
      }

      if (initialPlacement === "bottom" && !checkPositionFit(placements.bottom)) {
        if (checkPositionFit(placements.top)) {
          return "top";
        }
      }

      const alternatives = alternativePlacements[initialPlacement];

      for (let placement of alternatives) {
        if (checkPositionFit(placements[placement])) {
          return placement;
        }
      }

      return initialPlacement;
    };

    const bestPlacement = getBestPlacement();
    const chosen = placements[bestPlacement];
    // Only `top`/`left` are applied as CSS: setting `right`/`bottom` too (they are
    // coordinates, not CSS insets) stretched/clipped the popup. Keep it inside the viewport.
    const maxLeft = Math.max(0, viewportWidth - (matchWidth ? rect.width : targetWidth));
    const maxTop = Math.max(0, viewportHeight - targetHeight);
    const next: PositionStyle = {
      top: Math.round(Math.min(Math.max(0, chosen.top ?? 0), maxTop)),
      left: Math.round(Math.min(Math.max(0, chosen.left ?? 0), maxLeft)),
    };
    if (matchWidth) next.width = Math.round(rect.width);
    // Skip the state update when nothing changed (avoids render loops).
    setTargetPosition((prev) => (samePosition(prev, next) ? prev : next));
  }, [containerRef, targetRef, initialPlacement, matchWidth]);

  return { targetPosition, calculatePosition };
};

/**
 * Keeps a popup attached to its trigger while `active`: recalculates on scroll (any
 * scroll container), resize and on every animation frame in which the trigger moved
 * (parent layout shifts).
 */
export const useAutoUpdatePosition = (
  active: boolean,
  containerRef: RefObject<HTMLElement | null>,
  calculatePosition: () => void,
  targetRef?: RefObject<HTMLElement | null>
) => {
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let last = "";
    const tick = () => {
      const el = containerRef.current;
      if (el) {
        const r = el.getBoundingClientRect();
        const t = targetRef?.current;
        const key = `${r.top}|${r.left}|${r.width}|${r.height}|${t?.offsetWidth}|${t?.offsetHeight}`;
        if (key !== last) {
          last = key;
          calculatePosition();
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const onChange = () => calculatePosition();
    window.addEventListener("scroll", onChange, true);
    window.addEventListener("resize", onChange);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onChange, true);
      window.removeEventListener("resize", onChange);
    };
  }, [active, containerRef, calculatePosition, targetRef]);
};

export default useAdaptivePosition;
