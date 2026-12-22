import {
  FC,
  KeyboardEvent,
  memo,
  ReactNode,
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import FlexElement, { TypeFlexElement } from "../flex-element/FlexElement";
import styles from "./Popover.module.scss";
import useAdaptivePosition, {
  Placement,
  useAutoUpdatePosition,
} from "@custom-hooks/useAdaptivePosition";
import useEscapeKey from "@custom-hooks/useEscapeKey";
import { getFocusable } from "@custom-hooks/useFocusTrap";
import { cx } from "@utils/cx";
import Portal from "../portal/Portal";
import Backdrop from "@atoms/backdrop/Backdrop";

export type TypePopover = {
  placement?: Placement;
  content: ReactNode;
  children?: ReactNode;
  trigger?: "hover" | "click";
  open?: boolean;
  containerProps?: TypeFlexElement;
  contentProps?: TypeFlexElement;
  childrenProps?: TypeFlexElement;
  arrow?: boolean;
  arrowPlacement?: Placement;
  portalClassName?: string;
  onClose?: (triggerEvent?: MouseEvent) => void;
};

const Popover: FC<TypePopover> = ({
  placement = "bottom",
  content,
  trigger = "click",
  children,
  open,
  containerProps,
  contentProps,
  childrenProps,
  arrow = false,
  arrowPlacement,
  portalClassName,
  onClose,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useImperativeHandle(
    contentProps?.ref ?? { current: null },
    () => popoverRef.current as HTMLDivElement
  );
  useImperativeHandle(
    containerProps?.ref ?? { current: null },
    () => containerRef.current as HTMLDivElement
  );

  const childrenRef = useRef<HTMLDivElement | null>(null);
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;

  const handleVisibilityChange = useCallback(
    (newOpen: boolean, event?: MouseEvent) => {
      if (!isControlled) {
        setInternalOpen(newOpen);
      }
      if (newOpen === false) {
        onClose?.(event);
      }
    },
    [isControlled, onClose]
  );

  const arrowplc = {
    top: "bottom",
    topStart: "bottomStart",
    topEnd: "bottomEnd",
    bottom: "top",
    bottomStart: "topStart",
    bottomEnd: "topEnd",
    left: "right",
    leftStart: "rightStart",
    leftEnd: "rightEnd",
    right: "left",
    rightStart: "leftStart",
    rightEnd: "leftEnd",
  } as const;

  // Escape closes only the top-most overlay.
  useEscapeKey(!!isOpen, () => handleVisibilityChange(false));

  // When the trigger content has no focusable element of its own (e.g. plain text/icon),
  // expose the wrapper as a keyboard-operable button.
  const [triggerNeedsRole, setTriggerNeedsRole] = useState(false);
  useLayoutEffect(() => {
    const el = childrenRef.current;
    const needs = trigger === "click" && !!el && getFocusable(el).length === 0;
    setTriggerNeedsRole((prev) => (prev === needs ? prev : needs));
  });

  const { targetPosition, calculatePosition } = useAdaptivePosition({
    containerRef: childrenRef,
    targetRef: popoverRef,
    initialPlacement: placement,
  });

  useLayoutEffect(() => {
    if (isOpen) {
      calculatePosition();
    }
  }, [isOpen, calculatePosition]);

  // Stay attached to the trigger on scroll / resize / layout shifts.
  useAutoUpdatePosition(!!isOpen, childrenRef, calculatePosition, popoverRef);

  const handleClickOutside = useCallback(
    (event?: MouseEvent) => {
      if (!isOpen || trigger !== "click") {
        return;
      }
      handleVisibilityChange(false, event);
    },
    [isOpen, trigger, handleVisibilityChange]
  );

  const cancelCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    cancelCloseTimer();
    closeTimerRef.current = setTimeout(() => handleVisibilityChange(false), 100);
  }, [cancelCloseTimer, handleVisibilityChange]);

  const handleInteraction = {
    onMouseEnter: () => {
      if (trigger === "hover") {
        cancelCloseTimer();
        handleVisibilityChange(true);
      }
    },
    onMouseLeave: () => {
      if (trigger === "hover") {
        scheduleClose();
      }
    },
    onClick: () => trigger === "click" && handleVisibilityChange(true),
  };

  return (
    <FlexElement
      {...containerProps}
      ref={containerRef}
      {...handleInteraction}
      className={cx(styles.container, containerProps?.className)}
    >
      <FlexElement
        ref={childrenRef}
        dimensionX="fill"
        alignment="leftCenter"
        {...(triggerNeedsRole
          ? {
              role: "button",
              tabIndex: 0,
              "aria-haspopup": "dialog" as const,
              "aria-expanded": !!isOpen,
              onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleVisibilityChange(!isOpen);
                }
              },
            }
          : {})}
        {...childrenProps}
      >
        {children}
      </FlexElement>
      {isOpen && (
        <Portal
          className={portalClassName}
          onClickOutside={handleClickOutside}
          additionalRefs={[containerRef, popoverRef]}
        >
          <Backdrop showBackdrop={false} />
          <FlexElement
            {...contentProps}
            ref={popoverRef}
            data-popover-content
            style={{ ...targetPosition, ...(contentProps?.style ?? {}) }}
            className={cx(contentProps?.className, styles.content)}
            onMouseEnter={(e) => {
              if (trigger === "hover") cancelCloseTimer();
              contentProps?.onMouseEnter?.(e);
            }}
            onMouseLeave={(e) => {
              if (trigger === "hover") scheduleClose();
              contentProps?.onMouseLeave?.(e);
            }}
          >
            {arrow && (
              <div className={cx(styles.arrow, styles[arrowPlacement || arrowplc[placement]])} />
            )}
            {content}
          </FlexElement>
        </Portal>
      )}
    </FlexElement>
  );
};

export default memo(Popover);
