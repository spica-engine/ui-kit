import { memo, useRef, FC, useEffect, useState, useCallback } from "react";
import styles from "./Timeline.module.scss";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  TimeScale,
  ChartData,
  Chart,
  ChartOptions,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import zoomPlugin from "chartjs-plugin-zoom";
import annotationPlugin from "chartjs-plugin-annotation";
import "chartjs-adapter-date-fns";
import Icon from "@atoms/icon/Icon";
import Button from "@atoms/button/Button";
import FluidContainer, { TypeFluidContainer } from "@atoms/fluid-container/FluidContainer";
import FlexElement from "@atoms/flex-element/FlexElement";
import Text from "@atoms/text/Text";
import { utils } from "../../../utils";
import DraggableBar from "components/atoms/draggable-bar/DraggableBar";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  TimeScale,
  Title,
  Tooltip,
  Legend,
  zoomPlugin,
  annotationPlugin
);

export type TypeBarChartData = ChartData<"bar", (number | [number, number] | null)[], unknown>;
// Public chart.js types only (no internal `chart.js/dist/types/...` imports).
export type TypeScales = ChartOptions<"bar">["scales"];

export type TypePlugins = ChartOptions<"bar">["plugins"];

export type TypeBarPosition = { x: number; y: number } | null;

export type TypeUnit =
  | "millisecond"
  | "second"
  | "minute"
  | "hour"
  | "day"
  | "week"
  | "month"
  | "quarter"
  | "year";

export type TypeTimeline = {
  dateRange: { from: Date; to: Date };
  annotationRange?: { from: Date; to: Date };
  data: TypeBarChartData;
  showArrows?: boolean;
  onPan?: (direction: "left" | "right", seconds: number) => void;
  onClickBar?: (date: Date) => void;
  onChangeDateRange?: (date: { from: Date; to: Date }) => void;
  /** Accessible name of the chart canvas. Defaults to "Timeline from … to …". */
  chartLabel?: string;
} & TypeFluidContainer;

const Timeline: FC<TypeTimeline> = ({
  dateRange,
  annotationRange,
  data,
  showArrows = true,
  onPan,
  onClickBar,
  onChangeDateRange,
  chartLabel,
  ...props
}) => {
  const chartRef = useRef<Chart<"bar", number[], string> | null>(null);

  const [startBarPosition, setStartBarPosition] = useState<TypeBarPosition>(null);
  const [endBarPosition, setEndBarPosition] = useState<TypeBarPosition>(null);

  const getUnit = (): TypeUnit => {
    const diffInMinutes = utils.time.getDiffInMinutes(dateRange.from, dateRange.to);
    return utils.time.unitMapper(diffInMinutes);
  };

  const handlePan = (direction: "left" | "right") => {
    const ticks = chartRef?.current?.scales.x.ticks;
    if (!ticks) return;
    const valueInPercent = ticks.length * 0.1;
    const timeUnit = getUnit();
    const seconds = valueInPercent * utils.time.timeUnitsInSeconds[timeUnit];

    onPan?.(direction, seconds);
  };

  const handleClickBar = (event: MouseEvent) => {
    const chart = chartRef.current;
    if (!chart) return;

    const points = chart.getElementsAtEventForMode(event, "nearest", { intersect: true }, false);
    if (!points.length) return;

    const point = points[0];
    const xValueFrom = chart.data?.labels?.[point.index];
    if (!xValueFrom) return;

    onClickBar?.(new Date(xValueFrom));
  };

  const scales: TypeScales = {
    x: {
      type: "time",
      time: {
        unit: getUnit(),
        displayFormats: {
          [getUnit()]: "p",
        },
      },
      title: {
        display: false,
      },
      grid: {
        display: false,
      },
      border: {
        width: 3,
        color: "#d5e3fa",
      },
    },
    y: {
      title: {
        display: false,
      },
      grid: {
        display: false,
      },
      border: {
        width: 0,
      },
      ticks: {
        padding: 10,
      },
      offset: true,
      beginAtZero: true,
    },
  };

  const plugins: TypePlugins = {
    legend: {
      display: false,
    },
    annotation: {
      annotations: annotationRange
        ? {
            selectedBox: {
              type: "box",
              drawTime: "beforeDraw",
              xMin: annotationRange?.from.toISOString(),
              xMax: annotationRange?.to.toISOString(),
              backgroundColor: "#eaf0fd",
              borderWidth: 0,
            },
          }
        : {},
    },
  };

  // Place the range bars at the edges of the plot area. Runs after every data / range
  // change and on chart resize (previously only on mount, so the bars got out of place).
  const syncBarPositions = useCallback((chart?: Chart | null) => {
    const c = chart ?? chartRef.current;
    const left = c?.scales?.y?.right;
    if (!c || left === undefined) return;
    setStartBarPosition((prev) => (prev?.x === left && prev.y === 30 ? prev : { x: left, y: 30 }));
    setEndBarPosition((prev) =>
      prev?.x === c.width && prev.y === 30 ? prev : { x: c.width, y: 30 }
    );
  }, []);

  const options: any = {
    responsive: true,
    onClick: handleClickBar,
    onResize: (chart: Chart) => requestAnimationFrame(() => syncBarPositions(chart)),
    scales,
    plugins,
  };

  useEffect(() => {
    const raf = requestAnimationFrame(() => syncBarPositions());
    return () => cancelAnimationFrame(raf);
  }, [data, dateRange.from, dateRange.to, syncBarPositions]);

  const handleBarUp = (positionKey: TypeBarPosition, updateKey: "from" | "to") => {
    const scalesX = chartRef?.current?.scales?.x;
    const value = scalesX?.getValueForPixel(positionKey?.x || 0);
    if (!value) return;

    onChangeDateRange?.({
      ...dateRange,
      [updateKey]: new Date(value),
    });
  };

  const handleStartBarUp = () => handleBarUp(startBarPosition, "from");
  const handleEndBarUp = () => handleBarUp(endBarPosition, "to");

  return (
    <FluidContainer
      dimensionX="fill"
      alignment="top"
      gap={0}
      prefix={{
        children: showArrows && (
          <Button
            variant="filled"
            color="transparent"
            className={styles.pan}
            onClick={() => handlePan("left")}
            aria-label="Pan left"
            title="Pan left"
          >
            <Icon name="chevronLeft" size={32} />
          </Button>
        ),
      }}
      root={{
        dimensionX: "fill",
        dimensionY: "fill",
        children: (
          <FlexElement className={styles.container} dimensionX="fill" dimensionY={"fill"}>
            <Text className={`${styles.date} ${styles.from}`}>
              {utils.time.formatDateToEnUs(dateRange.from)}
            </Text>
            {startBarPosition && (
              <DraggableBar
                x={startBarPosition.x}
                y={startBarPosition.y}
                minX={chartRef.current?.scales.y.right}
                maxX={endBarPosition?.x}
                height={chartRef.current?.scales.y.height}
                onChange={setStartBarPosition}
                onUp={handleStartBarUp}
              />
            )}
            <Bar
              ref={chartRef}
              options={options}
              data={data}
              role="img"
              aria-label={
                chartLabel ??
                `Timeline from ${utils.time.formatDateToEnUs(dateRange.from)} to ${utils.time.formatDateToEnUs(dateRange.to)}`
              }
            />
            {endBarPosition && (
              <DraggableBar
                x={endBarPosition.x}
                y={endBarPosition.y}
                minX={startBarPosition?.x}
                maxX={chartRef.current?.width}
                height={chartRef.current?.scales.y.height}
                onChange={setEndBarPosition}
                onUp={handleEndBarUp}
              />
            )}
            <Text className={`${styles.date} ${styles.to}`}>
              {utils.time.formatDateToEnUs(dateRange.to)}
            </Text>
          </FlexElement>
        ),
      }}
      suffix={{
        children: showArrows && (
          <Button
            variant="filled"
            color="transparent"
            className={styles.pan}
            onClick={() => handlePan("right")}
            aria-label="Pan right"
            title="Pan right"
          >
            <Icon name="chevronRight" size={32} />
          </Button>
        ),
      }}
      {...props}
    />
  );
};

export default memo(Timeline);
