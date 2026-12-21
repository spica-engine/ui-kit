import { FC, HTMLAttributes, ReactNode, useId } from "react";
import { cx } from "@utils/cx";
import { IconName } from "@utils/iconList";
import Icon from "@atoms/icon/Icon";
import Skeleton from "@atoms/skeleton/Skeleton";
import styles from "./StatTile.module.scss";

export type TypeStatTileDelta = {
  /** Change versus the comparison period; the sign gives the direction. */
  value: number;
  /** Formats the absolute value (default: `12%`). */
  format?: (absoluteValue: number) => string;
  /** Set when a decrease is good (e.g. error rate, response time): down shows green. */
  invert?: boolean;
};

export type TypeStatTile = {
  label: ReactNode;
  value: ReactNode;
  delta?: TypeStatTileDelta;
  /** Comparison wording used in the delta's accessible text and tooltip. */
  comparisonLabel?: string;
  /** Data points for a tiny trend line. */
  sparkline?: number[];
  /** Accessible description of the trend line; without it the line is decorative. */
  sparklineLabel?: string;
  loading?: boolean;
  icon?: IconName;
} & Omit<HTMLAttributes<HTMLDivElement>, "children">;

const defaultFormat = (v: number) => `${v}%`;

const W = 100;
const H = 28;
const PAD = 2;

/** Builds polyline points scaled into the sparkline box. */
export const sparklinePoints = (data: number[]): string => {
  const values = data.filter((v) => Number.isFinite(v));
  if (values.length < 2) return "";
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  return values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * W;
      // Flat series sit in the middle.
      const y = max === min ? H / 2 : PAD + (1 - (v - min) / range) * (H - PAD * 2);
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
};

/** A KPI: label, big value, change versus a previous period and an optional trend line. */
const StatTile: FC<TypeStatTile> = ({
  label,
  value,
  delta,
  comparisonLabel = "from previous period",
  sparkline,
  sparklineLabel,
  loading = false,
  icon,
  className,
  ...props
}) => {
  const labelId = useId();
  const direction = !delta || delta.value === 0 ? "flat" : delta.value > 0 ? "up" : "down";
  const good = direction === "flat" ? undefined : (direction === "up") !== !!delta?.invert;
  const deltaTone = good === undefined ? styles.neutral : good ? styles.positive : styles.negative;
  const deltaText = delta ? (delta.format ?? defaultFormat)(Math.abs(delta.value)) : "";
  const deltaSpoken =
    direction === "flat" ? `no change ${comparisonLabel}` : `${direction} ${deltaText} ${comparisonLabel}`;
  const points = sparkline ? sparklinePoints(sparkline) : "";

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      aria-busy={loading || undefined}
      {...props}
      className={cx(styles.tile, className)}
    >
      <div className={styles.head}>
        {icon && (
          <span className={styles.icon} aria-hidden="true">
            <Icon name={icon} size={14} />
          </span>
        )}
        <span id={labelId} className={styles.label}>
          {label}
        </span>
      </div>

      {loading ? (
        <div className={styles.loading}>
          <Skeleton width="60%" height={24} />
          <Skeleton width="40%" height={10} />
        </div>
      ) : (
        <>
          <div className={styles.valueRow}>
            <span className={styles.value}>{value}</span>
            {delta && (
              <span className={cx(styles.delta, deltaTone)} title={deltaSpoken}>
                <span aria-hidden="true">
                  {direction === "up" ? "▲" : direction === "down" ? "▼" : "–"}
                  {direction !== "flat" && `\u00a0${deltaText}`}
                </span>
                <span className={styles.srOnly}>{deltaSpoken}</span>
              </span>
            )}
          </div>
          {points && (
            <svg
              className={cx(styles.sparkline, deltaTone)}
              viewBox={`0 0 ${W} ${H}`}
              preserveAspectRatio="none"
              role={sparklineLabel ? "img" : undefined}
              aria-label={sparklineLabel}
              aria-hidden={sparklineLabel ? undefined : true}
              focusable="false"
            >
              <polyline points={points} vectorEffect="non-scaling-stroke" />
            </svg>
          )}
        </>
      )}
    </div>
  );
};

export default StatTile;
