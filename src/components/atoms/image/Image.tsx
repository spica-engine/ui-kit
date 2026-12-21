import {
  CSSProperties,
  FC,
  ReactNode,
  SyntheticEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import Skeleton from "@atoms/skeleton/Skeleton";
import Lightbox, { TypeLightboxImage } from "./Lightbox";
import styles from "./Image.module.scss";

export type TypeImage = {
  src: string;
  /** Required text alternative. Use "" for a purely decorative image. */
  alt: string;
  srcSet?: string;
  sizes?: string;
  /** Width / height of the box (16 / 9, "4 / 3", 1). Reserves space so nothing shifts on load. */
  aspectRatio?: number | string;
  /** How the image fills the box when it has an aspect ratio. */
  fit?: "cover" | "contain";
  rounded?: "none" | "sm" | "md" | "lg" | "full";
  /** Defer loading until the image is near the viewport (default true). */
  lazy?: boolean;
  /** Shown instead of the image when it fails to load (default: an icon). */
  fallback?: ReactNode;
  /** Shown below the image (wraps the image in a <figure>). */
  caption?: ReactNode;
  /** Open a full-screen viewer on click. */
  zoomable?: boolean;
  /** Gallery opened by a zoomable image; next / previous move through it. */
  images?: TypeLightboxImage[];
  /** Position of this image in `images`. */
  index?: number;
  /** Accessible name of the zoom button (default "View larger: <alt>"). */
  zoomLabel?: string;
  /** Box width (CSS length or px). Defaults to the container's width. */
  width?: number | string;
  onLoad?: (event: SyntheticEvent<HTMLImageElement>) => void;
  onError?: (event: SyntheticEvent<HTMLImageElement>) => void;
  className?: string;
  style?: CSSProperties;
};

/**
 * An image in a fixed aspect-ratio box: a skeleton while loading, a fallback on error and an
 * optional lightbox viewer.
 */
const Image: FC<TypeImage> = ({
  src,
  alt,
  srcSet,
  sizes,
  aspectRatio,
  fit = "cover",
  rounded = "md",
  lazy = true,
  fallback,
  caption,
  zoomable = false,
  images,
  index = 0,
  zoomLabel,
  width,
  onLoad,
  onError,
  className,
  style,
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  const loaded = loadedSrc === src;
  const failed = failedSrc === src;

  // An image served from cache may be complete before React attaches onLoad.
  useLayoutEffect(() => {
    const img = imgRef.current;
    if (img?.complete) {
      if (img.naturalWidth > 0) setLoadedSrc(src);
      else if (img.currentSrc || img.src) setFailedSrc(src);
    }
  }, [src]);

  const ratio = typeof aspectRatio === "number" ? String(aspectRatio) : aspectRatio;
  const boxStyle: CSSProperties | undefined = ratio ? { aspectRatio: ratio } : undefined;
  const rootStyle: CSSProperties = { ...(width !== undefined && { width }), ...style };

  const content = failed ? (
    <span
      className={styles.fallback}
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
    >
      {fallback ?? <Icon name="imageMultiple" size={24} />}
    </span>
  ) : (
    <>
      {!loaded && <Skeleton className={styles.skeleton} radius={0} />}
      <img
        ref={imgRef}
        src={src}
        srcSet={srcSet}
        sizes={sizes}
        alt={alt}
        loading={lazy ? "lazy" : undefined}
        decoding="async"
        className={cx(styles.img, styles[fit], loaded && styles.loaded)}
        onLoad={(e) => {
          setLoadedSrc(src);
          onLoad?.(e);
        }}
        onError={(e) => {
          setFailedSrc(src);
          onError?.(e);
        }}
      />
    </>
  );

  const boxClass = cx(
    styles.frame,
    ratio ? styles.ratio : styles.natural,
    styles[`r-${rounded}`],
    !loaded && !failed && styles.loading
  );

  const canZoom = zoomable && !failed;
  const frame = canZoom ? (
    <button
      type="button"
      className={cx(boxClass, styles.zoomable)}
      style={boxStyle}
      aria-label={zoomLabel ?? (alt ? `View larger: ${alt}` : "View larger image")}
      aria-haspopup="dialog"
      onClick={() => setViewerOpen(true)}
    >
      {content}
      <span className={styles.zoomHint} aria-hidden="true">
        <Icon name="fullscreen" size={16} />
      </span>
    </button>
  ) : (
    <span className={boxClass} style={boxStyle} aria-busy={!loaded && !failed}>
      {content}
    </span>
  );

  const viewer = canZoom && (
    <Lightbox
      open={viewerOpen}
      onClose={() => setViewerOpen(false)}
      images={images?.length ? images : [{ src, srcSet, alt, caption }]}
      index={images?.length ? index : 0}
    />
  );

  if (caption) {
    return (
      <figure className={cx(styles.root, styles.figure, className)} style={rootStyle}>
        {frame}
        <figcaption className={styles.caption}>{caption}</figcaption>
        {viewer}
      </figure>
    );
  }

  return (
    <span className={cx(styles.root, className)} style={rootStyle}>
      {frame}
      {viewer}
    </span>
  );
};

export default Image;
