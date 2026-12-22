import React, { FC, ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import GridLayout, { Layout } from "react-grid-layout";
import styles from "./DashboardLayout.module.scss";
import { ChartData, ChartOptions, ChartType } from "chart.js";
import Icon from "@atoms/icon/Icon";
import Text from "@atoms/text/Text";
import FlexElement from "@atoms/flex-element/FlexElement";
import { TypeFluidContainer } from "@atoms/fluid-container/FluidContainer";
import DashboardItem from "@atoms/dashboard-item/DashboardItem";

export type TypeDashboardItem = {
  ratio: string;
  id: string;
  headerProps?: TypeFluidContainer;
  data?: ChartData<ChartType>;
  options?: ChartOptions<ChartType>;
  /** Header title of the item (falls back to the layout's `defaultTitle`). */
  title?: ReactNode;
  /** Chart type of the item. Defaults to "bar". */
  type?: ChartType;
};

export type TypeDashboardLayout = {
  dashboards?: TypeDashboardItem[] | undefined;
  /** localStorage key used to persist the layout. Pass `null` to disable persistence. */
  storageKey?: string | null;
  /** Title used for items without their own `title`. */
  defaultTitle?: ReactNode;
  /** Number of grid columns. */
  cols?: number;
  onLayoutChange?: (layout: Layout[]) => void;
};

const COLS = 8;

const createLayout = (dashboardItems: TypeDashboardItem[], cols = COLS) => {
  let currentX = 0;
  let currentY = 0;
  let currentRowHeight = 0;

  const layout: Layout[] = [];

  dashboardItems.forEach((item) => {
    const [rawW, rawH] = (item.ratio || "").split("/").map(Number);
    const w = Math.min(cols, rawW > 0 ? rawW : cols / 2);
    const h = rawH > 0 ? rawH : 2;
    if (currentX + w > cols) {
      currentY += currentRowHeight;
      currentX = 0;
      currentRowHeight = 0;
    }

    layout.push({ i: item.id, x: currentX, y: currentY, w, h });
    currentX += w;
    currentRowHeight = Math.max(currentRowHeight, h);
  });

  return layout;
};

const readLayout = (key: string | null): Layout[] => {
  if (!key) return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeLayout = (key: string | null, layout: Layout[]) => {
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(layout));
  } catch {
    // storage unavailable (private mode / quota) — layout just isn't persisted
  }
};

const DashboardLayout: FC<TypeDashboardLayout> = ({
  dashboards,
  storageKey = "dashboardLayout",
  defaultTitle = "Title",
  cols = COLS,
  onLayoutChange,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState<number>(0);
  const dashboardItems = useMemo(() => dashboards ?? [], [dashboards]);
  const [layout, setLayout] = useState<Layout[]>([]);

  // Track the container width (not the window width).
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    setWidth(el.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const next = Math.round(entries[0].contentRect.width);
      setWidth((prev) => (prev === next ? prev : next));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Use the saved layout for known items; generate positions for everything else.
  useEffect(() => {
    const ids = dashboardItems.map((item) => item.id);
    const saved = readLayout(storageKey).filter((item) => ids.includes(item.i));
    const savedIds = saved.map((item) => item.i);
    const missing = dashboardItems.filter((item) => !savedIds.includes(item.id));
    if (!missing.length) {
      setLayout(saved);
      return;
    }
    const bottom = saved.reduce((max, item) => Math.max(max, item.y + item.h), 0);
    const generated = createLayout(missing, cols).map((item) => ({ ...item, y: item.y + bottom }));
    setLayout([...saved, ...generated]);
  }, [dashboardItems, storageKey, cols]);

  const handleLayoutChange = (next: Layout[]) => {
    writeLayout(storageKey, next);
    onLayoutChange?.(next);
  };

  return (
    <div ref={containerRef} className={styles.layoutContainer}>
      {width > 0 && (
        <GridLayout
          className={styles.gridLayout}
          layout={layout}
          width={width}
          cols={cols}
          onLayoutChange={handleLayoutChange}
          draggableHandle=".dragHandle"
        >
          {layout.map((item) => {
            const dashboardItem = dashboardItems.find((d) => d.id === item.i);
            return (
              <div key={item.i} className={styles.gridItem}>
                {item.i !== "addNewComponent" ? (
                  <DashboardItem
                    chartProps={{
                      type: dashboardItem?.type ?? "bar",
                      data: dashboardItem?.data!,
                      options: dashboardItem?.options!,
                    }}
                    headerProps={{
                      content: dashboardItem?.title ?? defaultTitle,
                      suffix: (
                        <span className="dragHandle" title="Drag to move">
                          <Icon name="cog" className={styles.dragHandle} />
                        </span>
                      ),
                    }}
                  />
                ) : (
                  <FlexElement
                    className={styles.addNewComponent}
                    direction="vertical"
                    alignment="center"
                    dimensionX="fill"
                    gap={15}
                    dimensionY="fill"
                  >
                    <Icon name="plus" className={styles.plusIcon} />
                    <Text size="xlarge"> New Component</Text>
                  </FlexElement>
                )}
              </div>
            );
          })}
        </GridLayout>
      )}
    </div>
  );
};

export default DashboardLayout;
