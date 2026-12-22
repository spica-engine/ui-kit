import {
  Children,
  CSSProperties,
  FC,
  KeyboardEvent,
  ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import styles from "./Carousel.module.scss";

export type TypeCarouselLabels = {
  previous?: string;
  next?: string;
  /** Name of a pagination dot (default "Go to slide 3"). */
  goTo?: (slide: number) => string;
  /** Name of a slide (default "3 of 8"). */
  slide?: (slide: number, total: number) => string;
  pause?: string;
  play?: string;
};

export type TypeCarousel = {
  /** One slide per child. */
  children: ReactNode;
  /** Accessible name of the carousel region. */
  "aria-label": string;
  /**
   * Slides visible at once. A number, or a map of container min-widths (px) to counts:
   * `{ 0: 1, 560: 2, 900: 3 }`. Fractions (1.2) let the next slide peek in.
   */
  slidesPerView?: number | Record<number, number>;
  /** Space between slides (CSS length, default var(--spacing-10)). */
  gap?: number | string;
  /** Next on the last slide goes back to the first (and vice versa). */
  loop?: boolean;
  /** Advance automatically; `true` = every 5 s, or a delay in ms. Off with reduced motion. */
  autoplay?: boolean | number;
  showArrows?: boolean;
  showDots?: boolean;
  /** Called when the first visible slide changes. */
  onSlideChange?: (index: number) => void;
  labels?: TypeCarouselLabels;
  className?: string;
  style?: CSSProperties;
};

const defaultLabels: Required<TypeCarouselLabels> = {
  previous: "Previous slide",
  next: "Next slide",
  goTo: (n) => `Go to slide ${n}`,
  slide: (n, total) => `${n} of ${total}`,
  pause: "Pause autoplay",
  play: "Start autoplay",
};

const resolvePerView = (spec: TypeCarousel["slidesPerView"], width: number) => {
  if (spec === undefined) return 1;
  if (typeof spec === "number") return Math.max(1, spec);
  let best = 1;
  let bestAt = -Infinity;
  for (const [min, count] of Object.entries(spec)) {
    const at = Number(min);
    if (width >= at && at > bestAt) {
      best = count;
      bestAt = at;
    }
  }
  return Math.max(1, best);
};

const usePrefersReducedMotion = () => {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && !!window.matchMedia?.(query).matches
  );
  useEffect(() => {
    const mql = window.matchMedia?.(query);
    if (!mql) return;
    const update = () => setReduced(mql.matches);
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);
  return reduced;
};

const PauseIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="16"
    height="16"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
  >
    <rect x="6" y="5" width="4" height="14" rx="1" />
    <rect x="14" y="5" width="4" height="14" rx="1" />
  </svg>
);

/**
 * Horizontally scrolling slides with CSS scroll-snap: swipe / trackpad scrolling works
 * natively; buttons, dots and the arrow keys move one slide at a time.
 */
const Carousel: FC<TypeCarousel> = ({
  children,
  "aria-label": ariaLabel,
  slidesPerView = 1,
  gap = "var(--spacing-10)",
  loop = false,
  autoplay = false,
  showArrows = true,
  showDots = true,
  onSlideChange,
  labels: labelOverrides,
  className,
  style,
}) => {
  const labels = { ...defaultLabels, ...labelOverrides };
  const slides = Children.toArray(children);
  const total = slides.length;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  indexRef.current = index;
  const reducedMotion = usePrefersReducedMotion();
  const autoplayDelay = autoplay === true ? 5000 : typeof autoplay === "number" ? autoplay : 0;
  const [playing, setPlaying] = useState(autoplayDelay > 0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const perView = resolvePerView(slidesPerView, width);
  const maxIndex = Math.max(0, Math.ceil(total - perView));
  const canAutoplay = autoplayDelay > 0 && !reducedMotion && maxIndex > 0;
  const rotating = canAutoplay && playing && !hovered && !focused;

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const update = () => setWidth(el.getBoundingClientRect().width);
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** Distance between the starts of two neighbouring slides. */
  const stepSize = () => {
    const track = trackRef.current;
    const first = track?.children[0] as HTMLElement | undefined;
    if (!track || !first) return 0;
    const gapPx = parseFloat(getComputedStyle(track).columnGap) || 0;
    return first.getBoundingClientRect().width + gapPx;
  };

  const isRtl = () => !!rootRef.current && getComputedStyle(rootRef.current).direction === "rtl";

  const pending = useRef<number | null>(null);
  const pendingTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(pendingTimer.current), []);

  const goTo = useCallback(
    (target: number) => {
      const track = trackRef.current;
      if (!track) return;
      const next = Math.max(0, Math.min(maxIndex, target));
      const limit = track.scrollWidth - track.clientWidth;
      const offset = Math.min(limit, next * stepSize());
      // Until the scroll lands, intermediate positions must not change the index.
      pending.current = next;
      window.clearTimeout(pendingTimer.current);
      pendingTimer.current = window.setTimeout(() => (pending.current = null), 1500);
      track.scrollTo({
        left: isRtl() ? -offset : offset,
        behavior: reducedMotion ? "auto" : "smooth",
      });
      setIndex(next);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [maxIndex, reducedMotion]
  );

  const next = () => {
    if (indexRef.current < maxIndex) goTo(indexRef.current + 1);
    else if (loop) goTo(0);
  };
  const prev = () => {
    if (indexRef.current > 0) goTo(indexRef.current - 1);
    else if (loop) goTo(maxIndex);
  };

  // Follow the scroll position (swipe, trackpad, focus moving into a slide).
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const step = stepSize();
        if (!step) return;
        const pos = Math.abs(track.scrollLeft);
        const atEnd = pos >= track.scrollWidth - track.clientWidth - 2;
        const current = atEnd ? maxIndex : Math.min(maxIndex, Math.round(pos / step));
        if (pending.current !== null) {
          if (current !== pending.current) return;
          pending.current = null;
        }
        setIndex(current);
      });
    };
    // The user taking over (wheel, touch, drag) ends a programmatic scroll.
    const release = () => {
      pending.current = null;
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    track.addEventListener("wheel", release, { passive: true });
    track.addEventListener("pointerdown", release);
    track.addEventListener("touchstart", release, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener("scroll", onScroll);
      track.removeEventListener("wheel", release);
      track.removeEventListener("pointerdown", release);
      track.removeEventListener("touchstart", release);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maxIndex]);

  // Keep the index valid when the number of visible slides changes.
  useEffect(() => {
    if (index > maxIndex) setIndex(maxIndex);
  }, [index, maxIndex]);

  const firstChange = useRef(true);
  useEffect(() => {
    if (firstChange.current) {
      firstChange.current = false;
      return;
    }
    onSlideChange?.(index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => {
    if (!rotating) return;
    const id = window.setInterval(() => {
      goTo(indexRef.current >= maxIndex ? 0 : indexRef.current + 1);
    }, autoplayDelay);
    return () => window.clearInterval(id);
  }, [rotating, autoplayDelay, maxIndex, goTo]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    // Only the track and the carousel's own controls: keys inside slide content stay with it.
    if (target !== trackRef.current && target.dataset.carouselControl === undefined) return;
    switch (e.key) {
      case "ArrowLeft":
      case "ArrowRight": {
        e.preventDefault();
        const forward = (e.key === "ArrowRight") !== isRtl();
        if (forward) next();
        else prev();
        return;
      }
      case "Home":
        if (target !== trackRef.current) return;
        e.preventDefault();
        goTo(0);
        return;
      case "End":
        if (target !== trackRef.current) return;
        e.preventDefault();
        goTo(maxIndex);
    }
  };

  const hasPrev = loop ? maxIndex > 0 : index > 0;
  const hasNext = loop ? maxIndex > 0 : index < maxIndex;

  const rootStyle = {
    "--carousel-gap": typeof gap === "number" ? `${gap}px` : gap,
    "--carousel-per-view": perView,
    ...style,
  } as CSSProperties;

  return (
    <div
      ref={rootRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      className={cx(styles.carousel, className)}
      style={rootStyle}
      onKeyDown={onKeyDown}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      <div className={styles.viewport}>
        <div
          ref={trackRef}
          className={cx(styles.track, reducedMotion && styles.instant)}
          tabIndex={0}
          aria-live={rotating ? "off" : "polite"}
        >
          {slides.map((slide, i) => (
            <div
              key={i}
              role="group"
              aria-roledescription="slide"
              aria-label={labels.slide(i + 1, total)}
              className={styles.slide}
            >
              {slide}
            </div>
          ))}
        </div>
      </div>
      {((showDots && maxIndex > 0) || (showArrows && maxIndex > 0) || canAutoplay) && (
        <div className={styles.controls}>
          {canAutoplay && (
            <button
              type="button"
              className={styles.playButton}
              aria-label={playing ? labels.pause : labels.play}
              data-carousel-control=""
              onClick={() => setPlaying((p) => !p)}
            >
              {playing ? <PauseIcon /> : <Icon name="play" size={16} />}
            </button>
          )}
          {showArrows && maxIndex > 0 && (
            <button
              type="button"
              className={styles.arrow}
              aria-label={labels.previous}
              aria-disabled={!hasPrev || undefined}
              data-carousel-control=""
              onClick={() => hasPrev && prev()}
            >
              <Icon name="chevronLeft" size={18} className={styles.directional} />
            </button>
          )}
          {showDots && maxIndex > 0 && (
            <div className={styles.dots}>
              {Array.from({ length: maxIndex + 1 }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  className={styles.dot}
                  aria-label={labels.goTo(i + 1)}
                  aria-current={i === index ? "true" : undefined}
                  data-carousel-control=""
                  onClick={() => goTo(i)}
                />
              ))}
            </div>
          )}
          {showArrows && maxIndex > 0 && (
            <button
              type="button"
              className={styles.arrow}
              aria-label={labels.next}
              aria-disabled={!hasNext || undefined}
              data-carousel-control=""
              onClick={() => hasNext && next()}
            >
              <Icon name="chevronRight" size={18} className={styles.directional} />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default Carousel;
