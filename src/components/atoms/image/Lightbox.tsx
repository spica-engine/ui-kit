import { FC, KeyboardEvent, ReactNode, useEffect, useId, useRef, useState } from "react";
import useEscapeKey from "@custom-hooks/useEscapeKey";
import useFocusTrap from "@custom-hooks/useFocusTrap";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import Portal from "@atoms/portal/Portal";
import styles from "./Image.module.scss";

export type TypeLightboxImage = {
  src: string;
  /** Text alternative ("" for purely decorative images). */
  alt: string;
  srcSet?: string;
  caption?: ReactNode;
};

export type TypeLightbox = {
  images: TypeLightboxImage[];
  open: boolean;
  onClose: () => void;
  /** Shown image. Controlled when `onIndexChange` is given; otherwise the starting image. */
  index?: number;
  onIndexChange?: (index: number) => void;
  /** Wrap from the last image to the first. */
  loop?: boolean;
  /** Accessible name of the dialog (default "Image viewer"). */
  label?: string;
  closeLabel?: string;
  previousLabel?: string;
  nextLabel?: string;
  className?: string;
};

/**
 * A full-screen modal image viewer: close button, Escape, focus trap and — for a gallery —
 * previous / next buttons and the arrow keys.
 */
const Lightbox: FC<TypeLightbox> = ({
  images,
  open,
  onClose,
  index = 0,
  onIndexChange,
  loop = false,
  label = "Image viewer",
  closeLabel = "Close",
  previousLabel = "Previous image",
  nextLabel = "Next image",
  className,
}) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const captionId = useId();
  const [internal, setInternal] = useState(index);
  const controlled = onIndexChange !== undefined;

  // Uncontrolled: start from `index` every time the viewer opens.
  useEffect(() => {
    if (open && !controlled) setInternal(index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEscapeKey(open, onClose);
  useFocusTrap(dialogRef, open);

  if (!open || !images.length) return null;

  const count = images.length;
  const current = Math.max(0, Math.min(count - 1, controlled ? index : internal));
  const image = images[current];
  const hasPrev = loop ? count > 1 : current > 0;
  const hasNext = loop ? count > 1 : current < count - 1;

  const go = (next: number) => {
    const target = loop ? (next + count) % count : Math.max(0, Math.min(count - 1, next));
    if (target === current) return;
    if (!controlled) setInternal(target);
    onIndexChange?.(target);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (count < 2) return;
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    switch (e.key) {
      case "ArrowLeft":
      case "ArrowRight": {
        e.preventDefault();
        const forward = (e.key === "ArrowRight") !== rtl;
        go(current + (forward ? 1 : -1));
        return;
      }
      case "Home":
        e.preventDefault();
        go(0);
        return;
      case "End":
        e.preventDefault();
        go(count - 1);
    }
  };

  return (
    <Portal lockScroll>
      <div className={styles.lightboxBackdrop} data-portal-outside="" aria-hidden="true" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        aria-describedby={image.caption ? captionId : undefined}
        tabIndex={-1}
        className={cx(styles.lightbox, className)}
        onKeyDown={onKeyDown}
        onClick={(e) => {
          // A click on the empty area around the image closes the viewer.
          if (
            e.target === e.currentTarget ||
            (e.target as HTMLElement).dataset.stage !== undefined
          ) {
            onClose();
          }
        }}
      >
        <div className={styles.lightboxBar}>
          {count > 1 && (
            <span className={styles.lightboxCounter} aria-live="polite" aria-atomic="true">
              {current + 1} of {count}
            </span>
          )}
          <button
            type="button"
            className={cx(styles.lightboxButton, styles.lightboxClose)}
            aria-label={closeLabel}
            onClick={onClose}
          >
            <Icon name="close" size={18} />
          </button>
        </div>
        <div className={styles.lightboxStage} data-stage="">
          {count > 1 && (
            <button
              type="button"
              className={cx(styles.lightboxButton, styles.lightboxNav)}
              aria-label={previousLabel}
              aria-disabled={!hasPrev || undefined}
              onClick={() => hasPrev && go(current - 1)}
            >
              <Icon name="chevronLeft" size={20} className={styles.directional} />
            </button>
          )}
          <figure className={styles.lightboxFigure}>
            <img
              key={image.src}
              src={image.src}
              srcSet={image.srcSet}
              alt={image.alt}
              className={styles.lightboxImage}
            />
            {image.caption && (
              <figcaption id={captionId} className={styles.lightboxCaption}>
                {image.caption}
              </figcaption>
            )}
          </figure>
          {count > 1 && (
            <button
              type="button"
              className={cx(styles.lightboxButton, styles.lightboxNav)}
              aria-label={nextLabel}
              aria-disabled={!hasNext || undefined}
              onClick={() => hasNext && go(current + 1)}
            >
              <Icon name="chevronRight" size={20} className={styles.directional} />
            </button>
          )}
        </div>
      </div>
    </Portal>
  );
};

export default Lightbox;
