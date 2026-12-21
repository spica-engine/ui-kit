import { ClipboardEvent, FC, KeyboardEvent, memo, useMemo, useRef } from "react";
import { cx } from "@utils/cx";
import styles from "./OtpInput.module.scss";

export type TypeOtpInput = {
  value: string;
  onChange: (value: string) => void;
  /** Number of characters. Defaults to 6 (TOTP). */
  length?: number;
  /** `numeric` (default) accepts digits only; `alphanumeric` accepts letters and digits. */
  mode?: "numeric" | "alphanumeric";
  disabled?: boolean;
  /** Marks every box invalid (and the group aria-invalid). */
  invalid?: boolean;
  autoFocus?: boolean;
  /** Accessible name of the group. */
  "aria-label"?: string;
  /** id of an element describing the code (e.g. an error message). */
  "aria-describedby"?: string;
  /** Fired when the last box is filled, with the complete code. */
  onComplete?: (value: string) => void;
  className?: string;
};

/**
 * A one-time-code input: one box per character with auto-advance, Backspace to the previous
 * box, arrow keys, and pasting / autofilling the whole code at once.
 */
const OtpInput: FC<TypeOtpInput> = ({
  value,
  onChange,
  length = 6,
  mode = "numeric",
  disabled = false,
  invalid = false,
  autoFocus = false,
  "aria-label": ariaLabel = "Verification code",
  "aria-describedby": describedBy,
  onComplete,
  className,
}) => {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const clean = (raw: string) =>
    (mode === "numeric" ? raw.replace(/\D/g, "") : raw.replace(/[^a-z0-9]/gi, "")).toUpperCase();

  const chars = useMemo(() => {
    const list = value.split("").slice(0, length);
    return Array.from({ length }, (_, i) => list[i] ?? "");
  }, [value, length]);

  const focusBox = (index: number) => {
    const i = Math.max(0, Math.min(length - 1, index));
    inputsRef.current[i]?.focus();
    inputsRef.current[i]?.select();
  };

  const commit = (next: string) => {
    const sanitized = clean(next).slice(0, length);
    onChange(sanitized);
    if (sanitized.length === length) onComplete?.(sanitized);
    return sanitized;
  };

  const handleChange = (index: number, raw: string) => {
    const typed = clean(raw);
    if (!typed) return;
    // Fill from this box on (autofill may put the whole code into one box).
    const next = chars.slice();
    let cursor = index;
    for (const ch of typed) {
      if (cursor >= length) break;
      next[cursor++] = ch;
    }
    commit(next.join(""));
    focusBox(cursor);
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const next = chars.slice();
      if (next[index]) {
        next[index] = "";
        commit(next.join(""));
      } else if (index > 0) {
        next[index - 1] = "";
        commit(next.join(""));
        focusBox(index - 1);
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focusBox(index - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focusBox(index + 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      focusBox(0);
    } else if (e.key === "End") {
      e.preventDefault();
      focusBox(length - 1);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    focusBox(commit(e.clipboardData.getData("text")).length);
  };

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      aria-describedby={describedBy}
      className={cx(styles.row, className)}
    >
      {chars.map((ch, index) => (
        <input
          key={index}
          ref={(el) => {
            inputsRef.current[index] = el;
          }}
          className={cx(styles.box, ch && styles.filled, invalid && styles.invalid)}
          type="text"
          inputMode={mode === "numeric" ? "numeric" : "text"}
          autoComplete={index === 0 ? "one-time-code" : "off"}
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={length}
          value={ch}
          disabled={disabled}
          autoFocus={autoFocus && index === 0}
          aria-label={`Character ${index + 1} of ${length}`}
          aria-invalid={invalid || undefined}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </div>
  );
};

export default memo(OtpInput);
