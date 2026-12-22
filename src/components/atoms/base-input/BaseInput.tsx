import React, { cloneElement, useEffect, useId, useRef, useState } from "react";
import { cx } from "@utils/cx";
import InputGroup from "./InputGroup";
import { TypeFluidContainer } from "../fluid-container/FluidContainer";
import styles from "./BaseInput.module.scss";
import Text, { TypeText } from "../text/Text";
import FlexElement, { TypeFlexElement } from "../flex-element/FlexElement";
import { useOnClickOutside } from "custom-hooks/useOnClickOutside";
import { hasValue } from "../inputs/normal/shared/InputRow";

export type TypeBaseInputProps = {
  errorMessage?: string;
  description?: string;
  className?: string;
  inputContainerProps?: TypeFlexElement;
  helperTextContainerProps?: TypeFlexElement;
  helperTextProps?: TypeText;
  labelProps?: TypeFluidContainer & {
    focusedClassName?: string;
    dividerClassName?: string;
    divider?: boolean;
  };
  children: React.ReactElement<{
    ref?: React.RefObject<unknown>;
    onChange?: React.ChangeEventHandler<unknown>;
    value?: string | number | readonly string[] | undefined;
  }>;
  disabled?: boolean;
  readonly?: boolean;
  forceFocus?: boolean;
  onFocusChange?: (isFocused: boolean) => void;
  dropDownRef?: React.RefObject<HTMLElement | null>;
  /** id of the label element. The child input gets `aria-labelledby` pointing to it. */
  labelId?: string;
} & TypeFlexElement;

const BaseInput = ({
  errorMessage,
  description,
  labelProps,
  onFocusChange,
  disabled = false,
  readonly = false,
  inputContainerProps,
  helperTextProps,
  helperTextContainerProps,
  children,
  forceFocus = false,
  dropDownRef,
  labelId: labelIdProp,
  ...props
}: TypeBaseInputProps) => {
  const generatedId = useId();
  const labelId = labelIdProp ?? labelProps?.root?.id ?? `${generatedId}-label`;
  const helperId = `${generatedId}-helper`;
  const hasLabel = !!labelProps?.root?.children;
  const hasHelper = !!(errorMessage || description);
  const childProps = children.props as Record<string, unknown>;
  // Tie the visible label / helper text to the input (aria-labelledby / aria-describedby).
  const describedChild = cloneElement(children, {
    ...(hasLabel && !childProps["aria-labelledby"] ? { "aria-labelledby": labelId } : {}),
    ...(hasHelper && !childProps["aria-describedby"] ? { "aria-describedby": helperId } : {}),
    ...(errorMessage && childProps["aria-invalid"] === undefined ? { "aria-invalid": true } : {}),
  } as Record<string, unknown>);
  const [isFocused, setIsFocused] = useState(forceFocus);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleOnFocusChange = (isFocused: boolean) => {
    onFocusChange?.(isFocused);
    setIsFocused(isFocused);
  };

  useEffect(() => {
    handleOnFocusChange(forceFocus);
  }, [forceFocus]);

  useOnClickOutside({
    targetElements: [containerRef, dropDownRef],
    onClickOutside: () => {
      handleOnFocusChange(false);
    },
  });

  // Same look as InputRow: the field is "active" while focused or holding a value.
  const active = isFocused || hasValue(children.props.value);

  const handleClick = (e: React.MouseEvent) => {
    if (disabled || readonly) return;
    if (!containerRef.current?.contains(e.target as Node)) {
      return; // ignore portal clicks
    }
    handleOnFocusChange(true);
  };

  return (
    <InputGroup
      onClick={handleClick}
      ref={containerRef}
      direction="vertical"
      gap={2}
      {...props}
      className={cx(disabled && styles.disabled, props.className)}
    >
      <FlexElement
        dimensionX="fill"
        gap={15}
        {...inputContainerProps}
        className={cx(
          styles.baseInputContainer,
          inputContainerProps?.className,
          isFocused && styles.containerFocused,
          active && styles.active
        )}
      >
        <InputGroup.Label
          prefix={{
            children: labelProps?.prefix?.children,
            ...labelProps?.prefix,
          }}
          {...labelProps}
          root={{
            children: labelProps?.root?.children,
            ...labelProps?.root,
            id: labelId,
          }}
          isFocused={active}
          className={cx(labelProps?.className, active && (labelProps?.focusedClassName || styles.focused))}
          dividerClassName={labelProps?.dividerClassName}
        />
        {describedChild}
      </FlexElement>

      {(errorMessage || description) && (
        <InputGroup.HelperText
          alignment="leftCenter"
          dimensionX="fill"
          {...helperTextContainerProps}
          className={cx(styles.helperText, helperTextContainerProps?.className)}
        >
          <Text
            {...helperTextProps}
            size="xsmall"
            variant={errorMessage ? "danger" : "secondary"}
            className={helperTextProps?.className}
            id={helperId}
            role={errorMessage ? "alert" : undefined}
          >
            {errorMessage || description}
          </Text>
        </InputGroup.HelperText>
      )}
    </InputGroup>
  );
};

export default BaseInput;
