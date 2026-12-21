import { FC, ReactNode, useId, useState } from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import useCopyToClipboard from "@custom-hooks/useCopyToClipboard";
import styles from "./SecretField.module.scss";

export type TypeSecretField = {
  /** Accessible name and visible label. */
  label: string;
  value: string;
  /** Editable when given; read-only (display + copy) otherwise. */
  onChange?: (value: string) => void;
  /** Characters kept visible at the end while masked (e.g. 4 → "••••••3f9a"). */
  revealLast?: number;
  /** Hide the copy button. */
  noCopy?: boolean;
  /** Optional action such as "Rotate" or "Regenerate". */
  action?: { label: string; onClick: () => void; disabled?: boolean };
  /** Small text under the field, e.g. "Last rotated 3 days ago". */
  meta?: ReactNode;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
};

const mask = (value: string, keep: number) => {
  if (!value) return "";
  const tail = keep > 0 ? value.slice(-keep) : "";
  return "•".repeat(Math.max(8, Math.min(24, value.length - tail.length))) + tail;
};

/** A secret value (API key, token, password) that is masked until revealed. */
const SecretField: FC<TypeSecretField> = ({
  label,
  value,
  onChange,
  revealLast = 0,
  noCopy = false,
  action,
  meta,
  placeholder,
  disabled = false,
  className,
}) => {
  const id = useId();
  const [shown, setShown] = useState(false);
  const { copy, copied, failed } = useCopyToClipboard();
  const editable = !!onChange;

  return (
    <div className={cx(styles.field, disabled && styles.disabled, className)}>
      <label htmlFor={`${id}-input`} className={styles.label}>
        {label}
      </label>
      <div className={styles.box} data-input-box="">
        <Icon name="key" size={14} className={styles.lead} />
        {editable ? (
          <input
            id={`${id}-input`}
            className={styles.input}
            type={shown ? "text" : "password"}
            value={value}
            placeholder={placeholder}
            disabled={disabled}
            onChange={(e) => onChange?.(e.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
        ) : (
          <output id={`${id}-input`} className={cx(styles.input, styles.readonly)} aria-live="off">
            {shown ? value : mask(value, revealLast)}
          </output>
        )}
        <button
          type="button"
          className={styles.iconButton}
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? `Hide ${label}` : `Show ${label}`}
          aria-pressed={shown}
          disabled={disabled || !value}
        >
          <Icon name={shown ? "eyeOff" : "eye"} size={14} />
        </button>
        {!noCopy && (
          <button
            type="button"
            className={styles.iconButton}
            onClick={() => void copy(value)}
            aria-label={`Copy ${label}`}
            disabled={disabled || !value}
          >
            <Icon name={copied ? "check" : "contentCopy"} size={14} />
          </button>
        )}
        {action && (
          <button
            type="button"
            className={styles.action}
            onClick={action.onClick}
            disabled={disabled || action.disabled}
          >
            {action.label}
          </button>
        )}
      </div>
      {meta && <div className={styles.meta}>{meta}</div>}
      {/* Announces the copy result to screen readers. */}
      <span className={styles.srOnly} role="status" aria-live="polite">
        {copied ? `${label} copied` : failed ? "Copy failed" : ""}
      </span>
    </div>
  );
};

export default SecretField;
