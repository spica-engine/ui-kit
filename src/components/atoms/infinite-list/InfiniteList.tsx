import React, { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";

export type TypeInfiniteList = {
  /** Number of items rendered so far; a change means the last page arrived. */
  dataLength: number;
  /** Loads the next page. Called once per `dataLength` while the end of the list is visible. */
  next: () => void;
  hasMore: boolean;
  /** Shown at the end of the list while more items exist. */
  loader?: ReactNode;
  /** Id of the scrolling element; the viewport is used when omitted. */
  scrollableTarget?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

/**
 * Loads more items when the end of a list scrolls into view. A small IntersectionObserver
 * replacement for react-infinite-scroll-component.
 */
const InfiniteList = ({
  dataLength,
  next,
  hasMore,
  loader,
  scrollableTarget,
  className,
  style,
  children,
}: TypeInfiniteList) => {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const requestedFor = useRef<number | null>(null);
  // The loader shows only while a page is being fetched, not as a permanent footer.
  const [loadingFor, setLoadingFor] = useState<number | null>(null);
  const nextRef = useRef(next);
  nextRef.current = next;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!hasMore || !sentinel || typeof IntersectionObserver === "undefined") return;
    const root = scrollableTarget ? document.getElementById(scrollableTarget) : null;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        if (requestedFor.current === dataLength) return;
        requestedFor.current = dataLength;
        setLoadingFor(dataLength);
        nextRef.current();
      },
      { root, rootMargin: "0px 0px 120px 0px" }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, dataLength, scrollableTarget]);

  return (
    <div className={className} style={style}>
      {children}
      {hasMore && <div ref={sentinelRef}>{loadingFor === dataLength ? loader : null}</div>}
    </div>
  );
};

export default InfiniteList;
