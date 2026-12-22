import React, { useEffect, useState } from "react";
import { TypeFluidContainer } from "@atoms/fluid-container/FluidContainer";
import Select, { TypeSelect, TypeValue } from "@molecules/select/Select";
import styles from "./MultiSelection.module.scss";
import { TypeLabeledValue } from "@atoms/select-option/SelectOption";
import { cx } from "@utils/cx";

export type TypeMultiSelectionInput = {
  options?: (string | number | TypeLabeledValue)[];
  onChange?: (value: TypeValue) => void;
  value?: TypeValue;
  /** Extra props for the inner multi Select (searchable, maxCount, clearable…). */
  selectProps?: TypeSelect;
} & TypeFluidContainer;

/**
 * Compact multi-select (e.g. for table cells): shows the selected values as tags and opens
 * a dropdown to change them. `onChange` receives the new array of values.
 */
const MultipleSelectionMinimizedInput = ({
  options,
  value,
  selectProps,
  onChange,
  className,
  dimensionX,
  dimensionY,
  style,
  ...props
}: TypeMultiSelectionInput) => {
  const [selected, setSelected] = useState<(string | number)[]>(
    Array.isArray(value) ? value : []
  );
  useEffect(() => {
    setSelected(Array.isArray(value) ? value : []);
  }, [value]);

  return (
    <Select
      multiple
      options={options ?? []}
      value={selected}
      placeholder=""
      aria-label={(props["aria-label"] as string | undefined) ?? "Selected values"}
      dimensionX={dimensionX ?? "fill"}
      style={{
        ...(typeof dimensionY === "number" ? { minHeight: dimensionY } : {}),
        ...style,
      }}
      {...selectProps}
      onChange={(next) => {
        const arr = Array.isArray(next) ? next : [];
        setSelected(arr);
        onChange?.(arr);
        selectProps?.onChange?.(next);
      }}
      className={cx(styles.multiSelectionContainer, className, (selectProps as { className?: string } | undefined)?.className)}
    />
  );
};

export default MultipleSelectionMinimizedInput;
