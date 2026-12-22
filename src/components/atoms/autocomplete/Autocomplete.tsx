import React, {
  ChangeEvent,
  FC,
  KeyboardEvent,
  memo,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import styles from "./Autocomplete.module.scss";
import { TypeFluidContainer } from "../fluid-container/FluidContainer";
import ListItem from "../list-item/ListItem";
import InputWithIcon from "../input-with-icon/InputWithIcon";
import FlexElement from "../flex-element/FlexElement";
import { useOnClickOutside } from "custom-hooks/useOnClickOutside";
import useAdaptivePosition, { useAutoUpdatePosition } from "custom-hooks/useAdaptivePosition";
import { TypeInput } from "../input/Input";
import { cx } from "@utils/cx";

export type TypeAutocomplete = {
  options: string[];
  placement?: "bottom" | "top";
  popupClassName?: string;
  /**
   * Props for the inner input. `onChange` receives the real change event while typing and an
   * event-like `{ target: { value } }` object when an option is picked.
   */
  inputProps?: Omit<TypeInput, "value"> & { value?: string };
  /** Called with the picked option. */
  onSelect?: (value: string) => void;
} & TypeFluidContainer;

/** Minimal event-like object so `e.target.value` works for picked options too. */
const toChangeEvent = (value: string) =>
  ({
    target: { value },
    currentTarget: { value },
    type: "change",
    preventDefault: () => {},
    stopPropagation: () => {},
  }) as unknown as ChangeEvent<HTMLInputElement>;

const Autocomplete: FC<TypeAutocomplete> = ({
  className,
  placement = "bottom",
  popupClassName = "",
  options,
  inputProps,
  onSelect,
  ...props
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const listboxId = `${useId()}-listbox`;

  const [showMenu, setShowMenu] = useState(false);
  const [search, setSearch] = useState(inputProps?.value || "");
  const [filteredOptions, setFilteredOptions] = useState<string[]>(options);
  const [activeIndex, setActiveIndex] = useState(-1);

  useOnClickOutside({
    targetElements: [menuRef, containerRef],
    onClickOutside: () => setShowMenu(false),
  });

  const { targetPosition, calculatePosition } = useAdaptivePosition({
    containerRef,
    targetRef: menuRef,
    initialPlacement: placement,
    matchWidth: true,
  });

  useEffect(() => {
    setSearch(inputProps?.value || "");
  }, [inputProps?.value]);

  useEffect(() => {
    setFilteredOptions(
      search
        ? options.filter((option) => option.toLowerCase().includes(search.toLowerCase()))
        : options
    );
  }, [search, options]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [filteredOptions]);

  useLayoutEffect(() => {
    if (showMenu && containerRef.current && menuRef.current) {
      calculatePosition();
    }
  }, [showMenu, filteredOptions, calculatePosition]);

  useAutoUpdatePosition(showMenu, containerRef, calculatePosition, menuRef);

  // Our handler runs first, then the consumer's: a consumer onChange no longer replaces filtering.
  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    setSearch(event.target.value);
    if (!showMenu) setShowMenu(true);
    inputProps?.onChange?.(event);
  };

  const handleItemSelect = (selectedValue: string) => {
    setSearch(selectedValue);
    setShowMenu(false);
    inputProps?.onChange?.(toChangeEvent(selectedValue));
    onSelect?.(selectedValue);
  };

  // Clicking the input opens the menu (it no longer toggles it closed).
  const openMenu = () => {
    if (inputProps?.disabled) return;
    setShowMenu(true);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    inputProps?.onKeyDown?.(e);
    if (e.defaultPrevented) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!showMenu) setShowMenu(true);
      setActiveIndex((i) => Math.min(i + 1, filteredOptions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && showMenu && activeIndex >= 0 && filteredOptions[activeIndex]) {
      e.preventDefault();
      handleItemSelect(filteredOptions[activeIndex]);
    } else if (e.key === "Escape" && showMenu) {
      e.preventDefault();
      setShowMenu(false);
    }
  };

  const menuOpen = showMenu && filteredOptions.length > 0;
  const optionId = (i: number) => `${listboxId}-${i}`;

  return (
    <>
      <InputWithIcon
        ref={containerRef}
        className={className}
        inputProps={{
          ...inputProps,
          value: search,
          onChange: handleInputChange,
          onKeyDown: handleKeyDown,
          role: "combobox",
          "aria-autocomplete": "list",
          "aria-expanded": menuOpen,
          "aria-controls": menuOpen ? listboxId : undefined,
          "aria-activedescendant": menuOpen && activeIndex >= 0 ? optionId(activeIndex) : undefined,
          className: cx(inputProps?.className, styles.input),
        }}
        dimensionX="fill"
        onClick={openMenu}
        {...props}
      />
      {menuOpen && (
        <FlexElement
          ref={menuRef}
          id={listboxId}
          role="listbox"
          aria-label={inputProps?.["aria-label"] ?? inputProps?.placeholder ?? "Suggestions"}
          style={{ ...targetPosition }}
          className={cx(popupClassName, styles.menuItems)}
          direction="vertical"
          alignment="leftTop"
          gap={0}
        >
          {filteredOptions.map((option, index) => (
            <ListItem
              id={optionId(index)}
              role="option"
              tabIndex={-1}
              aria-selected={option.toLowerCase() === search.toLowerCase()}
              key={option}
              label={option}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleItemSelect(option)}
              active={index === activeIndex || option.toLowerCase() === search.toLowerCase()}
            />
          ))}
        </FlexElement>
      )}
    </>
  );
};

export default memo(Autocomplete);
