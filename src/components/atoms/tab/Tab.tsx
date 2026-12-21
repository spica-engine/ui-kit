import React, { FC, KeyboardEvent, memo, RefObject, useEffect, useRef, useState } from "react";
import FlexElement, { TypeFlexElement } from "../flex-element/FlexElement";
import FluidContainer, { TypeFluidContainer } from "../fluid-container/FluidContainer";
import styles from "./Tab.module.scss";
import { cx } from "@utils/cx";

export type TypeTab = {
  type?: "default" | "underline" | "window";
  items: TypeFluidContainer[];
  indicatorClassName?: string;
  indicatorMode?: "equal" | "fit";
  /** Active tab index. When provided the component is controlled. */
  value?: number;
  onChange?: (index: number) => void;
} & TypeFlexElement;

const Tab: FC<TypeTab> = ({
  type = "default",
  items,
  indicatorClassName,
  indicatorMode = "equal",
  value,
  onChange,
  ...props
}) => {
  const isControlled = value !== undefined && value !== null;
  const [internalIndex, setInternalIndex] = useState<number>(0);
  const activeIndex = isControlled ? (value as number) : internalIndex;
  const [tabWidths, setTabWidths] = useState<number[]>([]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  const selectIndex = (index: number) => {
    if (!isControlled) setInternalIndex(index);
    onChange?.(index);
  };

  useEffect(() => {
    const widths = itemRefs.current.map(
      (el) => (el?.offsetWidth || 0) + (type === "window" ? 5 : 20)
    );
    setTabWidths(widths);
  }, [items, indicatorMode, type]);

  const indicatorWidth =
    indicatorMode === "fit" ? tabWidths[activeIndex] || 0 : (tabWidths[activeIndex] ?? 2) - 2;

  const indicatorLeft = tabWidths.slice(0, activeIndex).reduce((a, b) => a + b - 5, 0);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>, index: number) => {
    let next: number | null = null;
    if (e.key === "ArrowRight") next = (index + 1) % items.length;
    else if (e.key === "ArrowLeft") next = (index - 1 + items.length) % items.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = items.length - 1;
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      selectIndex(index);
      return;
    }
    if (next === null) return;
    e.preventDefault();
    itemRefs.current[next]?.focus();
    selectIndex(next);
  };

  return (
    <FlexElement
      ref={containerRef}
      dimensionX="fill"
      gap={type === "window" ? 0 : 20}
      role="tablist"
      {...props}
      className={cx(styles.container, styles[type], props.className)}
    >
      {type !== "window" && (
        <div
          aria-hidden="true"
          className={cx(styles.indicator, indicatorClassName)}
          style={{ width: indicatorWidth, left: indicatorLeft }}
        />
      )}

      {items.map((item, index) => {
        const selected = index === activeIndex;
        // Item props first, then our own handlers / classes so they are never overridden.
        const { onClick: itemOnClick, onKeyDown: itemOnKeyDown, className: itemClassName, ...itemRest } =
          item;
        return (
          <FluidContainer
            key={index}
            dimensionX={indicatorMode === "equal" ? "fill" : "hug"}
            dimensionY="fill"
            mode="middle"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            {...itemRest}
            ref={
              ((el: HTMLDivElement | null) =>
                (itemRefs.current[index] = el)) as unknown as RefObject<HTMLDivElement>
            }
            prefix={{
              children: item.prefix?.children,
              ...item.prefix,
              className: cx(item.prefix?.className),
            }}
            root={{
              children: item.root?.children,
              ...item.root,
              className: cx(styles.root, item.root?.className),
            }}
            suffix={{
              children: item.suffix?.children,
              ...item.suffix,
              className: cx(item.suffix?.className),
            }}
            onClick={(e) => {
              itemOnClick?.(e);
              selectIndex(index);
            }}
            onKeyDown={(e) => {
              itemOnKeyDown?.(e);
              if (!e.defaultPrevented) handleKeyDown(e, index);
            }}
            className={cx(styles.item, styles[type], selected && styles.active, itemClassName)}
          />
        );
      })}
    </FlexElement>
  );
};

export default memo(Tab);
