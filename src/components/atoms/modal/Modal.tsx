import React, { FC, useRef, useState, useEffect, memo, useCallback, useId, useMemo } from "react";
import styles from "./Modal.module.scss";
import FlexElement, { TypeFlexElement } from "../flex-element/FlexElement";
import ModalHeader from "./header/ModalHeader";
import ModalBody from "./body/ModalBody";
import ModalFooter from "./footer/ModalFooter";
import Button from "../button/Button";
import Icon from "../icon/Icon";
import Backdrop from "../backdrop/Backdrop";
import Portal from "../portal/Portal";
import useEscapeKey from "@custom-hooks/useEscapeKey";
import useFocusTrap from "@custom-hooks/useFocusTrap";
import { cx } from "@utils/cx";
import { ModalContext } from "./ModalContext";

export type TypeModal = {
  animation?: "growFromCenter" | "zoomIn";
  showCloseButton?: boolean;
  /** Prevents closing via the close button, Escape and outside clicks (the modal shakes instead). */
  disableClose?: boolean;
  overflow?: boolean;
  children: React.ReactNode;
  /**
   * Called when the user asks to close (close button, Escape, outside click). When provided the
   * modal is controlled: its visibility follows `isOpen` only.
   */
  onClose?: () => void;
  showBackdrop?: boolean;
  backdropType?: "static" | "default";
  backdropClassName?: string;
  backdropProps?: React.HTMLAttributes<HTMLDivElement>;
  isOpen?: boolean;
  portalClassName?: string;
  /** Accessible name of the close button (default "Close"). */
  closeButtonLabel?: string;
  /** Lock page scroll while open (default true). */
  lockScroll?: boolean;
} & TypeFlexElement;

const ModalComponent: FC<TypeModal> = ({
  animation = "growFromCenter",
  showCloseButton = true,
  disableClose = false,
  overflow = true,
  children,
  onClose,
  showBackdrop = true,
  backdropType = "default",
  backdropClassName,
  backdropProps,
  isOpen = false,
  portalClassName,
  closeButtonLabel = "Close",
  lockScroll = true,
  ...props
}) => {
  // Uncontrolled usage (no onClose): the modal hides itself; reset whenever isOpen changes.
  const [internallyClosed, setInternallyClosed] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [animationController, setIsAnimationEnded] = useState(false);
  const [hasTitle, setHasTitle] = useState(false);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    setInternallyClosed(false);
  }, [isOpen]);

  const isVisible = isOpen && (onClose ? true : !internallyClosed);

  const shake = useCallback(() => {
    setIsShaking(true);
    setIsAnimationEnded(false);
    setTimeout(() => {
      setIsShaking(false);
      setIsAnimationEnded(true);
    }, 400);
  }, []);

  const handleClose = useCallback(() => {
    if (disableClose) {
      shake();
      return;
    }
    if (onClose) onClose();
    else setInternallyClosed(true);
  }, [onClose, disableClose, shake]);

  const handleClickOutside = useCallback(() => {
    if (backdropType !== "static" && !disableClose) {
      handleClose();
      return;
    }
    shake();
  }, [backdropType, disableClose, handleClose, shake]);

  useEscapeKey(isVisible, handleClose);
  useFocusTrap(contentRef, isVisible);

  const contextValue = useMemo(
    () => ({ titleId, registerTitle: () => setHasTitle(true) }),
    [titleId]
  );

  if (!isVisible) return null;

  const ariaLabelledBy =
    props["aria-labelledby"] ?? (!props["aria-label"] && hasTitle ? titleId : undefined);
  const ariaLabel = props["aria-label"] ?? (ariaLabelledBy ? undefined : "Dialog");

  return (
    <Portal
      className={portalClassName}
      onClickOutside={handleClickOutside}
      additionalRefs={[contentRef]}
      lockScroll={lockScroll}
    >
      <ModalContext.Provider value={contextValue}>
        <FlexElement className={styles.modalContainer} data-portal-outside="">
          <Backdrop showBackdrop={showBackdrop} {...backdropProps} className={backdropClassName} />
          <FlexElement
            ref={contentRef}
            alignment="top"
            direction="vertical"
            role="dialog"
            aria-modal="true"
            tabIndex={-1}
            {...props}
            aria-labelledby={ariaLabelledBy}
            aria-label={ariaLabel}
            className={cx(
              styles.modalContent,
              !animationController && styles[animation],
              !overflow && styles.noOverflow,
              isShaking && styles.shake,
              props.className
            )}
          >
            {showCloseButton && !disableClose && (
              <Button
                className={styles.closeButton}
                onClick={handleClose}
                children={<Icon name="close" />}
                variant="icon"
                type="button"
                aria-label={closeButtonLabel}
              />
            )}
            {children}
          </FlexElement>
        </FlexElement>
      </ModalContext.Provider>
    </Portal>
  );
};

const Modal = memo(ModalComponent) as unknown as FC<TypeModal> & {
  Header: typeof ModalHeader;
  Body: typeof ModalBody;
  Footer: typeof ModalFooter;
};

Modal.Header = ModalHeader;
Modal.Body = ModalBody;
Modal.Footer = ModalFooter;

export default Modal;
