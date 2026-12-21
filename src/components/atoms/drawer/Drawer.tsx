import React, { FC, useEffect, useRef, useState } from "react";
import Backdrop from "../backdrop/Backdrop";
import FlexElement, { TypeFlexElement } from "../flex-element/FlexElement";
import styles from "./Drawer.module.scss";
import Button from "../button/Button";
import Icon from "../icon/Icon";
import Portal from "../portal/Portal";
import useEscapeKey from "@custom-hooks/useEscapeKey";
import useFocusTrap from "@custom-hooks/useFocusTrap";
import { cx } from "@utils/cx";

export const drawerSizes = ["xs", "sm", "md", "lg", "xl", "full", "hug"] as const;
export type DrawerSize = (typeof drawerSizes)[number];

export type TypeDrawer = {
  placement: "top" | "right" | "bottom" | "left";
  size?: DrawerSize | number | string;
  children?: React.ReactNode;
  showBackdrop?: boolean;
  backdropType?: "static" | "default";
  backdropClassName?: string;
  backdropProps?: React.HTMLProps<HTMLDivElement>;
  showCloseButton?: boolean;
  isOpen?: boolean;
  onClose?: () => void;
  portalClassName?: string;
  contentClassName?: string;
  scrollableContentClassName?: string;
  /**
   * Modal drawer: traps focus, sets aria-modal and restores focus on close.
   * Defaults to `showBackdrop`.
   */
  modal?: boolean;
  /** Close on Escape (default true). */
  closeOnEscape?: boolean;
  /** Lock page scroll while open (default true). */
  lockScroll?: boolean;
  /** Accessible name of the close button (default "Close"). */
  closeButtonLabel?: string;
} & TypeFlexElement;

const TRANSITION_DURATION = 220;

const Drawer: FC<TypeDrawer> = ({
  placement,
  size = "hug",
  children,
  showBackdrop = false,
  backdropType = "default",
  backdropClassName,
  backdropProps,
  showCloseButton = true,
  isOpen = false,
  onClose,
  portalClassName,
  contentClassName,
  scrollableContentClassName,
  modal,
  closeOnEscape = true,
  lockScroll = true,
  closeButtonLabel = "Close",
  // Layout props of TypeFlexElement don't apply to the drawer panel itself.
  alignment: _alignment,
  direction: _direction,
  gap: _gap,
  dimensionX: _dimensionX,
  dimensionY: _dimensionY,
  ref: _ref,
  className,
  style,
  ...rest
}) => {
  const isModal = modal ?? showBackdrop;
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [inDom, setInDom] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(isOpen);
  const [isShaking, setIsShaking] = useState(false);

  // Mount/unmount the element based on isOpen
  useEffect(() => {
    if (isOpen) {
      setInDom(true);
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => setInDom(false), TRANSITION_DURATION);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // After element is mounted in DOM (off-screen), trigger the open transition
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!inDom) return;
    const rafId = requestAnimationFrame(() => setIsVisible(true));
    return () => cancelAnimationFrame(rafId);
  }, [inDom]);

  const handleClickOutside = () => {
    if (backdropType !== "static") {
      handleClose();
      return;
    }

    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 400);
  };

  const handleClose = () => {
    if (onClose) {
      onClose();
    } else {
      setIsVisible(false);
      setTimeout(() => setInDom(false), TRANSITION_DURATION);
    }
  };

  useEscapeKey(inDom && isOpen && closeOnEscape, () => handleClickOutsideOrEscape());
  useFocusTrap(panelRef, inDom && isOpen, { autoFocus: isModal, restoreFocus: true });

  // Escape behaves like a close request (static backdrop drawers shake instead).
  const handleClickOutsideOrEscape = () => handleClose();

  if (!inDom) return null;

  const isCustomSize =
    typeof size === "number" ||
    (typeof size === "string" && !drawerSizes.includes(size as DrawerSize));

  const sizeStyle = isCustomSize
    ? placement === "left" || placement === "right"
      ? // A fixed width never pushes the panel past a narrow (mobile) screen.
        { width: typeof size === "number" ? `${size}px` : size, maxWidth: "100vw" }
      : { height: typeof size === "number" ? `${size}px` : size, maxHeight: "100vh" }
    : {};

  return (
    <Portal className={portalClassName} lockScroll={lockScroll}>
      <FlexElement className={styles.drawerContainer}>
        <Backdrop
          showBackdrop={showBackdrop}
          {...backdropProps}
          className={backdropClassName}
          onClick={handleClickOutside}
        />
        <div
          ref={panelRef}
          role="dialog"
          aria-modal={isModal || undefined}
          aria-label={rest["aria-labelledby"] ? undefined : "Drawer"}
          tabIndex={-1}
          {...rest}
          className={cx(
            styles.contentContainer,
            styles[placement],
            !isCustomSize && styles[size as keyof typeof styles],
            isVisible && styles.open,
            isShaking && styles.shake,
            contentClassName,
            className
          )}
          style={{ ...sizeStyle, ...style }}
        >
          {showCloseButton && (
            <Button
              className={cx(
                styles.closeButton,
                placement === "right" ? styles.leftPosition : styles.rightPosition
              )}
              onClick={handleClose}
              children={<Icon name="close" />}
              variant="icon"
              type="button"
              aria-label={closeButtonLabel}
            />
          )}
          <div className={cx(styles.scrollableContent, scrollableContentClassName)}>
            {children}
          </div>
        </div>
      </FlexElement>
    </Portal>
  );
};

export default Drawer;
