import React, { type ReactNode, type FC, type RefObject, useEffect, useRef, useCallback } from "react";
import ReactDOM from "react-dom";
import styles from "./Portal.module.scss";
import { useLayer } from "../layer-manager/LayerManager";
import { lockBodyScroll, unlockBodyScroll } from "./scrollLock";
import { cx } from "@utils/cx";

export type TypePortalProps = {
  children: ReactNode;
  className?: string;
  onClickOutside?: (event?: MouseEvent) => void;
  additionalRefs?: RefObject<HTMLElement | null>[];
  /**
   * Lock `document.body` scrolling while mounted (ref-counted, so nested portals restore
   * correctly). Off by default: dropdowns, popovers and toasts must not lock page scroll.
   */
  lockScroll?: boolean;
};

const Portal: FC<TypePortalProps> = ({
  children,
  className,
  onClickOutside,
  additionalRefs = [],
  lockScroll = false,
}) => {
  const portalElRef = useRef<HTMLDivElement | null>(null);

  // Content rendered inside the portal counts as "inside" — except the empty full-screen
  // container itself and backdrops (elements carrying a data-portal-outside attribute).
  const isInsidePortal = useCallback((target: Node) => {
    const el = portalElRef.current;
    if (!el || target === el || !el.contains(target)) return false;
    if (target instanceof Element && target.hasAttribute("data-portal-outside")) return false;
    return true;
  }, []);

  useLayer(
    additionalRefs,
    onClickOutside as ((event: MouseEvent) => void) | undefined,
    !!onClickOutside,
    isInsidePortal
  );

  useEffect(() => {
    if (!lockScroll) return;
    lockBodyScroll();
    return unlockBodyScroll;
  }, [lockScroll]);

  return ReactDOM.createPortal(
    <div ref={portalElRef} data-portal="" className={cx(styles.container, className)}>
      {children}
    </div>,
    document.body
  );
};

export default Portal;
