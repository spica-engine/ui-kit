import { FC, useId, useRef, useState } from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import styles from "./KeyValueEditor.module.scss";

export type TypeKeyValuePair = { key: string; value: string };

export type TypeKeyValueEditor = {
  value: TypeKeyValuePair[];
  onChange: (value: TypeKeyValuePair[]) => void;
  /** Accessible name of the list (e.g. "Environment variables"). */
  label: string;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
  /** Mask the values (secrets); each row gets a reveal toggle. */
  secret?: boolean;
  /** Text of the add button. */
  addLabel?: string;
  /** Uppercase keys as they are typed (env var style). */
  uppercaseKeys?: boolean;
  /** Return an error message for a key, or null. Duplicates are always reported. */
  validateKey?: (key: string) => string | null;
  disabled?: boolean;
  className?: string;
};

/** Rows of key / value pairs (environment variables, headers, metadata). */
const KeyValueEditor: FC<TypeKeyValueEditor> = ({
  value,
  onChange,
  label,
  keyPlaceholder = "KEY",
  valuePlaceholder = "value",
  secret = false,
  addLabel = "Add",
  uppercaseKeys = false,
  validateKey,
  disabled = false,
  className,
}) => {
  const id = useId();
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const keyRefs = useRef<(HTMLInputElement | null)[]>([]);

  const counts = value.reduce<Record<string, number>>((acc, { key }) => {
    if (key) acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  const errorFor = (key: string) =>
    !key ? null : counts[key] > 1 ? "Duplicate key" : validateKey?.(key) ?? null;

  const update = (index: number, patch: Partial<TypeKeyValuePair>) =>
    onChange(value.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const add = () => {
    onChange([...value, { key: "", value: "" }]);
    requestAnimationFrame(() => keyRefs.current[value.length]?.focus());
  };

  const remove = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
    requestAnimationFrame(() => keyRefs.current[Math.max(0, index - 1)]?.focus());
  };

  return (
    <div className={cx(styles.editor, className)} role="group" aria-label={label}>
      {value.length > 0 && (
        <div className={styles.header} aria-hidden="true">
          <span>Key</span>
          <span>Value</span>
        </div>
      )}
      <ul className={styles.rows}>
        {value.map((row, index) => {
          const error = errorFor(row.key);
          const errorId = `${id}-err-${index}`;
          const show = !secret || revealed[index];
          return (
            <li key={index} className={styles.row}>
              <div className={styles.cells}>
                <input
                  ref={(el) => {
                    keyRefs.current[index] = el;
                  }}
                  className={cx(styles.input, styles.key, error && styles.invalid)}
                  value={row.key}
                  placeholder={keyPlaceholder}
                  aria-label={`Key ${index + 1}`}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? errorId : undefined}
                  disabled={disabled}
                  spellCheck={false}
                  autoComplete="off"
                  onChange={(e) =>
                    update(index, {
                      key: uppercaseKeys ? e.target.value.toUpperCase() : e.target.value,
                    })
                  }
                />
                <div className={styles.valueCell}>
                  <input
                    className={cx(styles.input, styles.value)}
                    type={show ? "text" : "password"}
                    value={row.value}
                    placeholder={valuePlaceholder}
                    aria-label={`Value of ${row.key || `key ${index + 1}`}`}
                    disabled={disabled}
                    spellCheck={false}
                    autoComplete="off"
                    onChange={(e) => update(index, { value: e.target.value })}
                  />
                  {secret && (
                    <button
                      type="button"
                      className={styles.iconButton}
                      aria-label={show ? "Hide value" : "Show value"}
                      aria-pressed={show}
                      onClick={() => setRevealed((r) => ({ ...r, [index]: !r[index] }))}
                    >
                      <Icon name={show ? "eyeOff" : "eye"} size={14} />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  className={styles.iconButton}
                  aria-label={`Remove ${row.key || `row ${index + 1}`}`}
                  disabled={disabled}
                  onClick={() => remove(index)}
                >
                  <Icon name="delete" size={14} />
                </button>
              </div>
              {error && (
                <div id={errorId} className={styles.error}>
                  {error}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {value.length === 0 && <div className={styles.empty}>Nothing added yet.</div>}
      <button type="button" className={styles.add} onClick={add} disabled={disabled}>
        <Icon name="plus" size={14} />
        {addLabel}
      </button>
    </div>
  );
};

export default KeyValueEditor;
