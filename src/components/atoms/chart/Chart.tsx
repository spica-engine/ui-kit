import { useEffect, useRef } from "react";
import { Chart, ChartType, ChartData, ChartOptions, Plugin } from "chart.js/auto";

export type TypeChartComponentProps<T extends ChartType> = {
  type: T;
  data: ChartData<T>;
  options?: ChartOptions<T>;
  className?: string;
  style?: React.CSSProperties;
  plugins?: Plugin<T>[];
  /** Accessible name of the chart (role="img"). Defaults to the chart title / dataset labels. */
  "aria-label"?: string;
  /** Optional longer description rendered as canvas fallback content. */
  description?: string;
};

const defaultLabel = (type: ChartType, data: ChartData, options?: unknown): string => {
  const title = (options as { plugins?: { title?: { text?: unknown } } } | undefined)?.plugins
    ?.title?.text;
  if (typeof title === "string" && title) return title;
  if (Array.isArray(title) && title.length) return title.join(" ");
  const datasets = (data?.datasets ?? [])
    .map((d) => d.label)
    .filter((l): l is string => !!l);
  return `${type} chart${datasets.length ? `: ${datasets.join(", ")}` : ""}`;
};

const ChartComponent = <T extends ChartType>({
  type,
  data,
  options,
  className,
  style,
  plugins,
  "aria-label": ariaLabel,
  description,
}: TypeChartComponentProps<T>) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartInstanceRef = useRef<Chart<T> | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    chartInstanceRef.current = new Chart<T>(ctx, {
      type,
      data,
      options: options! || {},
      plugins: plugins || [],
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [type, data, options, plugins]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={style}
      role="img"
      aria-label={ariaLabel ?? defaultLabel(type, data as ChartData, options)}
    >
      {description}
    </canvas>
  );
};

export default ChartComponent;
