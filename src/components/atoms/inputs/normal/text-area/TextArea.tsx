import { ChangeEventHandler, FC, memo, useId, useRef, useState } from "react";
import { TypeFlexElement } from "../../../flex-element/FlexElement";
import styles from "./TextArea.module.scss";
import { IconName } from "@utils/iconList";
import { cx } from "@utils/cx";
import InputRow, { hasValue } from "../shared/InputRow";

export type TypeTextArea = {
  value?: string;
  textAreaProps?: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
    rows?: number;
    cols?: number;
  };
  containerProps?: TypeFlexElement;
  title?: string;
  icon?: IconName;
  description?: string;
  placeholder?: string;
  onChange?: ChangeEventHandler<HTMLTextAreaElement>;
  /** Show the small type badge next to the title (hidden by default). */
  showTypeBadge?: boolean;
};

const TextAreaInput: FC<TypeTextArea> = ({
  value,
  title,
  icon = "fieldTextarea",
  textAreaProps,
  containerProps,
  description,
  placeholder,
  onChange,
  showTypeBadge = false,
}) => {
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const textAreaId = textAreaProps?.id ?? `${id}-textarea`;
  const descriptionId = `${id}-description`;
  const [focused, setFocused] = useState(false);

  return (
    <InputRow
      className={cx(styles.field, containerProps?.className)}
      style={containerProps?.style}
      label={title}
      icon={icon}
      htmlFor={textAreaId}
      filled={hasValue(value)}
      focused={focused}
      multiline
      description={description}
      descriptionId={descriptionId}
      suffix={showTypeBadge ? <span className={styles.fieldType}>textarea</span> : undefined}
      onRowClick={() => textAreaRef.current?.focus()}
    >
      <textarea
        className={styles.textAreaInput}
        value={value}
        onChange={onChange}
        placeholder={placeholder ?? (title ? `Enter ${title}` : "")}
        ref={textAreaRef}
        id={textAreaId}
        aria-describedby={description ? descriptionId : undefined}
        rows={3}
        {...textAreaProps}
        onFocus={(e) => {
          setFocused(true);
          textAreaProps?.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          textAreaProps?.onBlur?.(e);
        }}
      />
    </InputRow>
  );
};

export default memo(TextAreaInput);
