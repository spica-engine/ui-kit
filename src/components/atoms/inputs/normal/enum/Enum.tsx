import { TypeFlexElement } from "@atoms/flex-element/FlexElement";
import Select, { TypeSelect, TypeValue } from "@molecules/select/Select";
import { FC, memo, useId, useState } from "react";
import { cx } from "@utils/cx";
import { IconName } from "@utils/iconList";
import InputRow, { hasValue } from "../shared/InputRow";
import styles from "./Enum.module.scss";

export type TypeEnum = {
  selectClassName?: string;
  label: string;
  options: { label: string; value: string }[];
  onChange?: (value: TypeValue) => void;
  value?: TypeValue;
  description?: string;
  iconName?: IconName;
  /** Extra props for the inner Select (searchable, clearable, disabled…). */
  selectProps?: Partial<TypeSelect>;
} & TypeFlexElement;

const Enum: FC<TypeEnum> = ({
  selectClassName = "",
  label = "",
  options = [],
  onChange,
  value,
  description,
  iconName = "fieldSelect",
  selectProps,
  ...props
}) => {
  const id = useId();
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  // Uncontrolled use (no `value`): remember the last choice so the row shows as filled.
  const [picked, setPicked] = useState<TypeValue | undefined>(undefined);
  const current = value !== undefined ? value : picked;
  return (
    <InputRow
      className={props.className}
      style={props.style}
      label={label || undefined}
      icon={iconName}
      labelId={labelId}
      filled={hasValue(current)}
      description={description}
      descriptionId={descriptionId}
      onRowClick={(e) => {
        // A click on the label area opens the Select like a click on the Select itself.
        const combobox = e.currentTarget.querySelector<HTMLElement>('[role="combobox"]');
        if (combobox && !combobox.contains(e.target as Node)) combobox.click();
      }}
    >
      <Select
        className={cx(styles.select, selectClassName)}
        placeholder=""
        aria-labelledby={label ? labelId : undefined}
        aria-label={label ? undefined : "Select"}
        aria-describedby={description ? descriptionId : undefined}
        options={options}
        value={value}
        onChange={(v) => {
          setPicked(v);
          onChange?.(v);
        }}
        {...selectProps}
      />
    </InputRow>
  );
};

export default memo(Enum);
