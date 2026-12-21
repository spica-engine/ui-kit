import { CSSProperties, FC } from "react";
import { cx } from "@utils/cx";
import styles from "./Skeleton.module.scss";

export type TypeSkeleton = {
  width?: number | string;
  height?: number | string;
  /** Round (avatars, icons). */
  circle?: boolean;
  /** Render this many text lines instead of one block; the last line is shorter. */
  lines?: number;
  radius?: number | string;
  className?: string;
  style?: CSSProperties;
};

/**
 * A placeholder shape shown while content loads. It is decorative (aria-hidden): put
 * `aria-busy="true"` on the region that is loading.
 */
const Skeleton: FC<TypeSkeleton> = ({
  width,
  height,
  circle = false,
  lines,
  radius,
  className,
  style,
}) => {
  if (lines && lines > 0) {
    return (
      <span className={cx(styles.lines, className)} style={{ width, ...style }} aria-hidden="true">
        {Array.from({ length: lines }, (_, i) => (
          <span
            key={i}
            className={styles.block}
            style={{
              height: height ?? 10,
              width: i === lines - 1 && lines > 1 ? "62%" : "100%",
              borderRadius: radius,
            }}
          />
        ))}
      </span>
    );
  }
  return (
    <span
      className={cx(styles.block, circle && styles.circle, className)}
      style={{
        width: width ?? (circle ? height ?? 32 : "100%"),
        height: height ?? (circle ? width ?? 32 : 12),
        borderRadius: radius,
        ...style,
      }}
      aria-hidden="true"
    />
  );
};

export default Skeleton;
