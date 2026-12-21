import {
  cloneElement,
  createContext,
  FC,
  isValidElement,
  ReactElement,
  ReactNode,
  useContext,
  useId,
} from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import { IconName } from "@utils/iconList";
import styles from "./Field.module.scss";

export type TypeFieldIds = {
  /** id for the control (put it on the <input>, or the element that receives focus). */
  controlId: string;
  labelId: string;
  /** Space-separated ids for `aria-describedby` (description and error), or undefined. */
  describedBy?: string;
  invalid: boolean;
  required: boolean;
};

const FieldContext = createContext<TypeFieldIds | null>(null);

/** Ids and state of the surrounding <Field>, for custom controls that can't be auto-wired. */
export const useField = () => useContext(FieldContext);

export type TypeField = {
  label?: ReactNode;
  /** Helper text under the control. */
  description?: ReactNode;
  /** Error message. Shown instead of nothing; marks the control `aria-invalid`. */
  error?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  /** Icon in front of the label. */
  icon?: IconName;
  /**
   * `stacked`: label above the control (forms, drawers).
   * `inline`: label and control in one bordered row, divided by a line that grows on focus.
   */
  layout?: "stacked" | "inline";
  /** Width of the label column in the inline layout (px). */
  labelWidth?: number;
  /** Something at the end of the label row (a type badge, a "Reset" link…). */
  labelSuffix?: ReactNode;
  /**
   * The control. A single element is wired automatically: it gets `id` (unless it has one),
   * `aria-describedby`, `aria-invalid` and `aria-required`. Use `useField()` for anything else.
   */
  children: ReactNode;
  /** Show the inline layout's focused state (for controls whose focus lives in a portal). */
  focused?: boolean;
  /** Mark the inline row as holding a value (the divider stays visible). Defaults to whether
   * the control's `value` prop is non-empty. */
  filled?: boolean;
  className?: string;
  id?: string;
};

const Field: FC<TypeField> = ({
  label,
  description,
  error,
  required = false,
  disabled = false,
  icon,
  layout = "stacked",
  labelWidth = 120,
  labelSuffix,
  children,
  focused,
  filled,
  className,
  id,
}) => {
  const generated = useId();
  const base = id ?? generated;
  const invalid = !!error;
  const descriptionId = description ? `${base}-description` : undefined;
  const errorId = invalid ? `${base}-error` : undefined;

  const child = isValidElement(children)
    ? (children as ReactElement<Record<string, unknown>>)
    : null;
  const childId = (child?.props.id as string | undefined) ?? undefined;
  const controlId = childId ?? `${base}-control`;
  const labelId = `${base}-label`;
  const describedBy = cx(descriptionId, errorId) || undefined;

  const ids: TypeFieldIds = { controlId, labelId, describedBy, invalid, required };
  const value = child?.props.value;
  const isFilled =
    filled ??
    (value !== undefined && value !== null && value !== "" && !(Array.isArray(value) && !value.length));

  const control = child
    ? cloneElement(child, {
        id: controlId,
        "aria-describedby": cx(child.props["aria-describedby"] as string | undefined, describedBy) || undefined,
        ...(invalid && child.props["aria-invalid"] === undefined ? { "aria-invalid": true } : {}),
        ...(required && child.props["aria-required"] === undefined ? { "aria-required": true } : {}),
        ...(disabled && child.props.disabled === undefined ? { disabled: true } : {}),
      })
    : children;

  const labelNode = label ? (
    <label id={labelId} htmlFor={controlId} className={styles.label}>
      {icon && <Icon name={icon} size="sm" className={styles.icon} />}
      <span className={styles.labelText}>{label}</span>
      {required && (
        <span className={styles.required} aria-hidden="true">
          *
        </span>
      )}
    </label>
  ) : null;

  const helper = (
    <>
      {description && (
        <div id={descriptionId} className={styles.description}>
          {description}
        </div>
      )}
      {invalid && (
        <div id={errorId} className={styles.error} role="alert">
          <Icon name="alertCircle" size={12} className={styles.errorIcon} />
          <span>{error}</span>
        </div>
      )}
    </>
  );

  return (
    <FieldContext.Provider value={ids}>
      <div
        className={cx(
          styles.field,
          styles[layout],
          invalid && styles.invalid,
          disabled && styles.disabled,
          className
        )}
        data-focused={focused || undefined}
        data-filled={isFilled || undefined}
      >
        {layout === "inline" ? (
          <>
            <div className={styles.row}>
              {labelNode && (
                <div className={styles.labelColumn} style={{ width: labelWidth }}>
                  {labelNode}
                </div>
              )}
              {labelNode && <span className={styles.divider} aria-hidden="true" />}
              <div className={styles.control}>{control}</div>
              {labelSuffix && <div className={styles.suffix}>{labelSuffix}</div>}
            </div>
            {helper}
          </>
        ) : (
          <>
            {(labelNode || labelSuffix) && (
              <div className={styles.head}>
                {labelNode}
                {labelSuffix && <div className={styles.suffix}>{labelSuffix}</div>}
              </div>
            )}
            <div className={styles.control}>{control}</div>
            {helper}
          </>
        )}
      </div>
    </FieldContext.Provider>
  );
};

export default Field;
