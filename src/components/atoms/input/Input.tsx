import {
  memo,
  useState,
  FC,
  RefObject,
  InputHTMLAttributes,
  useEffect,
  useRef,
  useCallback,
  ChangeEvent,
} from "react";
import styles from "./Input.module.scss";
import { TypeFlexDimension } from "@utils/interface";
import { useFlexStyles } from "custom-hooks/useFlexStyles";
import { cx } from "@utils/cx";

export type TypeInput = {
  /**
   * Delay (ms) before `onChange` is called. When omitted (or 0) `onChange` is called
   * synchronously with the real React change event.
   */
  debounceDelay?: number;
  ref?: RefObject<HTMLInputElement | null>;
} & InputHTMLAttributes<HTMLInputElement> &
  TypeFlexDimension;

const Input: FC<TypeInput> = ({
  debounceDelay,
  dimensionX,
  dimensionY,
  ref,
  value,
  onChange,
  ...props
}) => {
  const isControlled = value !== undefined;
  const [localValue, setLocalValue] = useState(value);
  // True while a debounced onChange has not been flushed to the parent yet.
  const pendingRef = useRef(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    // Don't overwrite newer keystrokes with a stale parent value while a change is pending.
    if (pendingRef.current) return;
    setLocalValue(value);
  }, [value]);

  useEffect(() => () => clearTimeout(timeoutRef.current), []);

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      setLocalValue(e.target.value);
      if (!debounceDelay || debounceDelay <= 0) {
        onChangeRef.current?.(e);
        return;
      }
      pendingRef.current = true;
      clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => {
        pendingRef.current = false;
        // React 17+ no longer pools events, so the real event can be passed later.
        onChangeRef.current?.(e);
      }, debounceDelay);
    },
    [debounceDelay]
  );

  const { classes, inlineStyles } = useFlexStyles<TypeFlexDimension>({
    dimensionX: dimensionX,
    dimensionY: dimensionY,
  });

  return (
    <input
      ref={ref}
      {...props}
      value={isControlled ? (localValue ?? "") : undefined}
      onChange={handleChange}
      className={cx(props.className, styles.input, classes)}
      style={{ ...inlineStyles, ...props.style }}
    />
  );
};

export default memo(Input);
