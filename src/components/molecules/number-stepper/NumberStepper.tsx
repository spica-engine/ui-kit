import {
  ChangeEvent,
  FC,
  KeyboardEvent,
  MouseEvent,
  PointerEvent,
  ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import InputRow from "@atoms/inputs/normal/shared/InputRow";
import { countDecimals, defaultParse, roundTo } from "./stepperMath";
import styles from "./NumberStepper.module.scss";

export type TypeNumberStepper = {
  value: number | null;
  onChange: (value: number | null) => void;
  /** Accessible name; shown as the field label unless `hideLabel`. */
  label: string;
  hideLabel?: boolean;
  min?: number;
  max?: number;
  /** Amount added by +/−, ArrowUp/Down. PageUp/Down move 10 steps. Defaults to 1. */
  step?: number;
  /** Decimal places kept (and shown). Defaults to the decimals of `step`. */
  precision?: number;
  /** Text shown for a value (also used as `aria-valuetext`), e.g. currency or a unit suffix. */
  formatValue?: (value: number) => string;
  /** Reads typed text back into a number; return `null` for text that is not a number. */
  parseValue?: (text: string) => number | null;
  /** Allow emptying the field (emits `null`). Defaults to true. */
  allowEmpty?: boolean;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  description?: ReactNode;
  error?: ReactNode;
  size?: "sm" | "md";
  name?: string;
  id?: string;
  className?: string;
};

const HOLD_DELAY = 400;
const HOLD_INTERVAL = 60;

/**
 * A number field with − / + buttons. Text can be typed freely and is committed on blur or
 * Enter (text that is not a number reverts). ArrowUp/Down step, PageUp/Down step ×10,
 * Home/End jump to min/max; holding a button repeats.
 */
const NumberStepper: FC<TypeNumberStepper> = ({
  value,
  onChange,
  label,
  hideLabel = false,
  min = Number.NEGATIVE_INFINITY,
  max = Number.POSITIVE_INFINITY,
  step = 1,
  precision,
  formatValue,
  parseValue = defaultParse,
  allowEmpty = true,
  placeholder,
  disabled = false,
  readOnly = false,
  invalid = false,
  description,
  error,
  size = "md",
  name,
  id,
  className,
}) => {
  const autoId = useId();
  const inputId = id ?? `${autoId}-input`;
  const descriptionId = `${autoId}-description`;
  const errorId = `${autoId}-error`;
  const decimals = precision ?? countDecimals(step);
  const format = (n: number) =>
    formatValue ? formatValue(n) : precision !== undefined ? n.toFixed(precision) : String(n);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  // The value most recently emitted, so a held button keeps counting before the parent re-renders.
  const latest = useRef(value);
  latest.current = value;
  const holdTimer = useRef<number | undefined>(undefined);

  const display = value === null || value === undefined ? "" : format(value);
  const normalize = (n: number) => roundTo(Math.min(max, Math.max(min, n)), decimals);
  const interactive = !disabled && !readOnly;

  const emit = (next: number | null) => {
    if (next !== latest.current) onChange(next);
    latest.current = next;
    setDraft(next === null ? "" : format(next));
  };

  /** Reads the draft; `undefined` means the text is not a number. */
  const readDraft = (): number | null | undefined => {
    if (!draft.trim()) return null;
    const parsed = parseValue(draft);
    return parsed === null || Number.isNaN(parsed) ? undefined : parsed;
  };

  const commit = () => {
    const parsed = readDraft();
    if (parsed === undefined || (parsed === null && !allowEmpty)) {
      setDraft(display); // revert
      return;
    }
    emit(parsed === null ? null : normalize(parsed));
  };

  /** The value to step from: the typed text while editing, else the committed value. */
  const base = () => {
    if (editing) {
      const parsed = readDraft();
      if (parsed !== undefined && parsed !== null) return parsed;
    }
    return latest.current;
  };

  /** Moves by `delta`; returns false when already at the bound. */
  const stepBy = (delta: number) => {
    const current = base();
    const next =
      current === null ? normalize(Math.min(max, Math.max(min, 0))) : normalize(current + delta);
    if (current !== null && next === current) return false;
    emit(next);
    return true;
  };

  const atMin = value !== null && value <= min;
  const atMax = value !== null && value >= max;

  const stopHold = () => {
    window.clearTimeout(holdTimer.current);
    window.clearInterval(holdTimer.current);
    holdTimer.current = undefined;
    window.removeEventListener("pointerup", stopHold);
    window.removeEventListener("pointercancel", stopHold);
  };

  useEffect(() => stopHold, []);

  const startHold = (direction: 1 | -1) => (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || !interactive) return;
    stopHold();
    if (!stepBy(direction * step)) return;
    window.addEventListener("pointerup", stopHold);
    window.addEventListener("pointercancel", stopHold);
    holdTimer.current = window.setTimeout(() => {
      holdTimer.current = window.setInterval(() => {
        if (!stepBy(direction * step)) stopHold();
      }, HOLD_INTERVAL);
    }, HOLD_DELAY);
  };

  // Pointer presses step on pointerdown; this handles clicks without a pointer (screen readers).
  const virtualClick = (direction: 1 | -1) => (e: MouseEvent<HTMLButtonElement>) => {
    if (e.detail === 0 && interactive) stepBy(direction * step);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!interactive) return;
    const keys: Record<string, () => void> = {
      ArrowUp: () => stepBy(step),
      ArrowDown: () => stepBy(-step),
      PageUp: () => stepBy(step * 10),
      PageDown: () => stepBy(-step * 10),
      Home: () => Number.isFinite(min) && emit(normalize(min)),
      End: () => Number.isFinite(max) && emit(normalize(max)),
      Enter: commit,
      Escape: () => setDraft(display),
    };
    const action = keys[e.key];
    if (!action) return;
    if ((e.key === "Home" && !Number.isFinite(min)) || (e.key === "End" && !Number.isFinite(max)))
      return;
    e.preventDefault();
    action();
  };

  const describedBy =
    [description && descriptionId, error && errorId].filter(Boolean).join(" ") || undefined;

  return (
    <InputRow
      label={hideLabel ? undefined : label}
      htmlFor={inputId}
      filled={display !== ""}
      invalid={invalid || !!error}
      disabled={disabled}
      description={description}
      descriptionId={descriptionId}
      error={error}
      errorId={errorId}
      className={cx(styles.stepper, styles[size], className)}
      onRowClick={(e) => {
        if (!(e.target as HTMLElement).closest("button")) inputRef.current?.focus();
      }}
    >
      <input
        ref={inputRef}
        id={inputId}
        name={name}
        type="text"
        role="spinbutton"
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        className={styles.input}
        value={editing ? draft : display}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        aria-label={hideLabel ? label : undefined}
        aria-valuenow={value ?? undefined}
        aria-valuemin={Number.isFinite(min) ? min : undefined}
        aria-valuemax={Number.isFinite(max) ? max : undefined}
        aria-valuetext={display || undefined}
        aria-invalid={invalid || !!error || undefined}
        aria-describedby={describedBy}
        onFocus={() => {
          setEditing(true);
          setDraft(display);
        }}
        onBlur={() => {
          commit();
          setEditing(false);
        }}
        onChange={(e: ChangeEvent<HTMLInputElement>) => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
      />
      <span className={styles.buttons}>
        <button
          type="button"
          tabIndex={-1}
          className={styles.button}
          aria-label={`Decrease ${label}`}
          aria-controls={inputId}
          disabled={!interactive || atMin}
          onMouseDown={(e) => e.preventDefault()}
          onPointerDown={startHold(-1)}
          onPointerLeave={stopHold}
          onClick={virtualClick(-1)}
        >
          <Icon name="minus" size={14} />
        </button>
        <button
          type="button"
          tabIndex={-1}
          className={styles.button}
          aria-label={`Increase ${label}`}
          aria-controls={inputId}
          disabled={!interactive || atMax}
          onMouseDown={(e) => e.preventDefault()}
          onPointerDown={startHold(1)}
          onPointerLeave={stopHold}
          onClick={virtualClick(1)}
        >
          <Icon name="plus" size={14} />
        </button>
      </span>
    </InputRow>
  );
};

export default NumberStepper;
