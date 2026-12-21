import {
  Children,
  CSSProperties,
  FC,
  Fragment,
  isValidElement,
  KeyboardEvent,
  PointerEvent,
  ReactElement,
  ReactNode,
  useCallback,
  useId,
  useRef,
  useState,
} from "react";
import { cx } from "@utils/cx";
import styles from "./ResizablePanels.module.scss";

export type TypeResizablePanel = {
  children?: ReactNode;
  /** Initial size in percent of the group. Panels without one share what is left. */
  defaultSize?: number;
  /** Minimum size in percent (default 0). */
  minSize?: number;
  /** Maximum size in percent (default 100). */
  maxSize?: number;
  /** Name used for the handle after this panel ("Resize <label>"). */
  label?: string;
  id?: string;
  className?: string;
  style?: CSSProperties;
};

/**
 * One panel of a `ResizablePanels` group. It only carries props; the group renders it.
 */
export const ResizablePanel: FC<TypeResizablePanel> = ({ children }) => <>{children}</>;
ResizablePanel.displayName = "ResizablePanel";

export type TypeResizablePanels = {
  children: ReactNode;
  /** "horizontal": panels side by side; "vertical": stacked. */
  direction?: "horizontal" | "vertical";
  /** Persist sizes in localStorage under this key. */
  storageKey?: string;
  /** Called with the new sizes (percent) after every resize. */
  onSizesChange?: (sizes: number[]) => void;
  /** Arrow-key step in percent (default 2). */
  keyboardStep?: number;
  /** Shift + arrow step in percent (default 10). */
  keyboardStepLarge?: number;
  className?: string;
  style?: CSSProperties;
};

type PanelConfig = {
  min: number;
  max: number;
  defaultSize?: number;
};

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const round = (v: number) => Math.round(v * 100) / 100;

const computeDefaults = (panels: PanelConfig[]): number[] => {
  const known = panels.reduce((sum, p) => sum + (p.defaultSize ?? 0), 0);
  const unknown = panels.filter((p) => p.defaultSize === undefined).length;
  const share = unknown ? Math.max(0, 100 - known) / unknown : 0;
  const raw = panels.map((p) => p.defaultSize ?? share);
  const total = raw.reduce((a, b) => a + b, 0) || 1;
  return raw.map((v, i) => round(clamp((v / total) * 100, panels[i].min, panels[i].max)));
};

const readStorage = (key: string | undefined, length: number): number[] | null => {
  if (!key) return null;
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? "null");
    if (
      Array.isArray(parsed) &&
      parsed.length === length &&
      parsed.every((v) => typeof v === "number" && Number.isFinite(v) && v >= 0)
    )
      return parsed;
  } catch {
    // Unavailable storage or bad JSON: fall back to the defaults.
  }
  return null;
};

const writeStorage = (key: string | undefined, sizes: number[]) => {
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(sizes));
  } catch {
    // Ignore quota / privacy-mode errors.
  }
};

/** Bounds of the panel before handle `i` while it trades space with the panel after it. */
const pairBounds = (sizes: number[], panels: PanelConfig[], i: number) => {
  const sum = sizes[i] + sizes[i + 1];
  return {
    sum,
    min: Math.max(panels[i].min, sum - panels[i + 1].max),
    max: Math.min(panels[i].max, sum - panels[i + 1].min),
  };
};

/**
 * Panels separated by draggable, keyboard-accessible handles.
 * Handles: arrows resize (Shift = larger step), Home/End jump to min/max, double-click resets.
 */
const ResizablePanels: FC<TypeResizablePanels> = ({
  children,
  direction = "horizontal",
  storageKey,
  onSizesChange,
  keyboardStep = 2,
  keyboardStepLarge = 10,
  className,
  style,
}) => {
  const baseId = useId();
  const panelElements = Children.toArray(children).filter(
    (c): c is ReactElement<TypeResizablePanel> => isValidElement(c)
  );
  const panels: PanelConfig[] = panelElements.map((el) => ({
    min: clamp(el.props.minSize ?? 0, 0, 100),
    max: clamp(el.props.maxSize ?? 100, 0, 100),
    defaultSize: el.props.defaultSize,
  }));
  const defaults = computeDefaults(panels);

  const [state, setState] = useState<number[]>(
    () => readStorage(storageKey, panels.length) ?? defaults
  );
  // Panels added or removed: start over from the defaults.
  const sizes = state.length === panels.length ? state : defaults;

  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const drag = useRef<{
    index: number;
    start: number;
    startSizes: number[];
    available: number;
  } | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);

  const horizontal = direction === "horizontal";

  const commit = useCallback(
    (next: number[]) => {
      setState(next);
      writeStorage(storageKey, next);
      onSizesChange?.(next);
    },
    [storageKey, onSizesChange]
  );

  const resizePair = (base: number[], i: number, value: number) => {
    const { sum, min, max } = pairBounds(base, panels, i);
    const first = round(clamp(value, min, max));
    const next = [...base];
    next[i] = first;
    next[i + 1] = round(sum - first);
    if (next[i] !== sizes[i] || next[i + 1] !== sizes[i + 1]) commit(next);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>, i: number) => {
    const step = e.shiftKey ? keyboardStepLarge : keyboardStep;
    const decrease = horizontal ? "ArrowLeft" : "ArrowUp";
    const increase = horizontal ? "ArrowRight" : "ArrowDown";
    const { min, max } = pairBounds(sizes, panels, i);
    let value: number;
    if (e.key === decrease) value = sizes[i] - step;
    else if (e.key === increase) value = sizes[i] + step;
    else if (e.key === "Home") value = min;
    else if (e.key === "End") value = max;
    else return;
    e.preventDefault();
    resizePair(sizes, i, value);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>, i: number) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.focus();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const available = panelRefs.current.reduce((sum, el) => {
      if (!el) return sum;
      const rect = el.getBoundingClientRect();
      return sum + (horizontal ? rect.width : rect.height);
    }, 0);
    drag.current = {
      index: i,
      start: horizontal ? e.clientX : e.clientY,
      startSizes: sizes,
      available: available || 1,
    };
    setDragging(i);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const delta = ((horizontal ? e.clientX : e.clientY) - d.start) / d.available;
    const total = d.startSizes.reduce((a, b) => a + b, 0);
    resizePair(d.startSizes, d.index, d.startSizes[d.index] + delta * total);
  };

  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    drag.current = null;
    setDragging(null);
    if (e.currentTarget.hasPointerCapture?.(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const reset = (i: number) => {
    const { sum } = pairBounds(sizes, panels, i);
    const ratio = defaults[i] / (defaults[i] + defaults[i + 1] || 1);
    resizePair(sizes, i, sum * ratio);
  };

  return (
    <div
      className={cx(styles.group, styles[direction], dragging !== null && styles.dragging, className)}
      style={style}
      data-direction={direction}
    >
      {panelElements.map((el, i) => {
        const panelId = el.props.id ?? `${baseId}-panel-${i}`;
        const isLast = i === panelElements.length - 1;
        const bounds = isLast ? null : pairBounds(sizes, panels, i);
        return (
          <Fragment key={el.key ?? i}>
            <div
              ref={(node) => {
                panelRefs.current[i] = node;
              }}
              id={panelId}
              className={cx(styles.panel, el.props.className)}
              style={{ ...el.props.style, flexGrow: sizes[i], flexShrink: 1, flexBasis: 0 }}
              data-panel-size={sizes[i]}
            >
              {el.props.children}
            </div>
            {bounds && (
              <div
                role="separator"
                tabIndex={0}
                aria-orientation={horizontal ? "vertical" : "horizontal"}
                aria-controls={panelId}
                aria-label={
                  el.props.label ? `Resize ${el.props.label}` : `Resize panel ${i + 1}`
                }
                aria-valuenow={Math.round(sizes[i])}
                aria-valuemin={Math.round(bounds.min)}
                aria-valuemax={Math.round(bounds.max)}
                className={cx(styles.handle, dragging === i && styles.active)}
                onKeyDown={(e) => handleKeyDown(e, i)}
                onPointerDown={(e) => handlePointerDown(e, i)}
                onPointerMove={handlePointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onLostPointerCapture={endDrag}
                onDoubleClick={() => reset(i)}
              />
            )}
          </Fragment>
        );
      })}
    </div>
  );
};

export default ResizablePanels;
