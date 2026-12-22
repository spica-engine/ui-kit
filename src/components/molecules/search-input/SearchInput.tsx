import { ChangeEvent, FC, InputHTMLAttributes, KeyboardEvent, useRef } from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import Spinner from "@atoms/spinner/Spinner";
import styles from "./SearchInput.module.scss";

export type TypeSearchInput = {
  value: string;
  onChange: (value: string) => void;
  /** Accessible name (defaults to the placeholder, then "Search"). */
  "aria-label"?: string;
  placeholder?: string;
  /** Show a spinner instead of the magnifier while results load. */
  loading?: boolean;
  /** Width in px, or "fill". */
  width?: number | "fill";
  /** Called on Enter. */
  onSubmit?: (value: string) => void;
  className?: string;
  inputProps?: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">;
};

/** A search box with a clear button; Escape clears it. */
const SearchInput: FC<TypeSearchInput> = ({
  value,
  onChange,
  "aria-label": ariaLabel,
  placeholder = "Search",
  loading = false,
  width = 220,
  onSubmit,
  className,
  inputProps,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    inputProps?.onKeyDown?.(e);
    if (e.key === "Escape" && value) {
      // Clear first; a second Escape can close whatever the box lives in.
      e.preventDefault();
      e.stopPropagation();
      onChange("");
    } else if (e.key === "Enter") {
      onSubmit?.(value);
    }
  };

  return (
    <div
      className={cx(styles.search, className)}
      style={{ width: width === "fill" ? "100%" : width }}
      role="search"
      data-input-box=""
    >
      <span className={styles.lead} aria-hidden="true">
        {loading ? <Spinner size="small" /> : <Icon name="search" size={14} />}
      </span>
      <input
        ref={inputRef}
        type="search"
        {...inputProps}
        value={value}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder ?? "Search"}
        aria-busy={loading || undefined}
        onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        className={styles.input}
      />
      {value && (
        <button
          type="button"
          className={styles.clear}
          aria-label="Clear search"
          onClick={() => {
            onChange("");
            inputRef.current?.focus();
          }}
        >
          <Icon name="close" size={12} />
        </button>
      )}
    </div>
  );
};

export default SearchInput;
