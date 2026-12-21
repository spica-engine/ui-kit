import React, {
  FC,
  KeyboardEvent,
  memo,
  MouseEvent,
  Ref,
  RefObject,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import styles from "./Select.module.scss";
import Portal from "components/atoms/portal/Portal";
import FluidContainer, { TypeFluidContainer } from "@atoms/fluid-container/FluidContainer";
import FlexElement from "@atoms/flex-element/FlexElement";
import Icon from "@atoms/icon/Icon";
import Text from "@atoms/text/Text";
import Input from "@atoms/input/Input";
import Chip from "@atoms/chip/Chip";
import SelectOption, { TypeLabeledValue } from "@atoms/select-option/SelectOption";
import useAdaptivePosition, { useAutoUpdatePosition } from "@custom-hooks/useAdaptivePosition";
import useEscapeKey from "@custom-hooks/useEscapeKey";
import { IconName } from "@utils/iconList";
import { cx } from "@utils/cx";

export type TypeValue = string | number | (string | number)[];

export type TypeSelectRef = {
  toggleDropdown: (toggleValue?: boolean) => void;
  clear: () => void;
};

export type TypeOptionGroup = {
  label: string;
  items: (string | number | TypeLabeledValue)[];
};

type TypeOptionItem = string | number | TypeLabeledValue;

export type TypeSelect = {
  value?: TypeValue;
  options?: TypeOptionItem[];
  groups?: TypeOptionGroup[];
  placeholder?: string;
  placement?: "bottom" | "top";
  multiple?: boolean;
  maxCount?: number;
  disabled?: boolean;
  clearable?: boolean;
  searchable?: boolean;
  showFooter?: boolean;
  allowFreeform?: boolean;
  prefixIcon?: IconName;
  popupClassName?: string;
  optionProps?: TypeFluidContainer;
  selectRef?: Ref<TypeSelectRef>;
  disableClick?: boolean;
  onChange?: (value: TypeValue) => void;
  externalDropdownRef?: RefObject<HTMLDivElement | null>;
  /** Close the dropdown after picking an option. Default: `true` for single, `false` for multiple. */
  closeOnSelect?: boolean;
  /** Accessible name of the search input (default "Search options"). */
  searchLabel?: string;
};

// Stable default: a new `[]` on every render was a dependency of the positioning layout
// effect and caused "Maximum update depth exceeded" when only `groups` were passed.
const EMPTY_OPTIONS: TypeOptionItem[] = [];

const getOptionValue = (opt: TypeOptionItem): string | number =>
  typeof opt === "object" ? opt.value : opt;

const getOptionLabel = (opt: TypeOptionItem): string =>
  typeof opt === "object" ? opt.label : String(opt);

const Select: FC<TypeSelect & TypeFluidContainer> = ({
  value,
  options = EMPTY_OPTIONS,
  groups,
  placeholder = "Select an option",
  placement = "bottom",
  multiple = false,
  disabled = false,
  maxCount,
  clearable = false,
  searchable = false,
  showFooter = false,
  allowFreeform = false,
  prefixIcon,
  popupClassName = "",
  optionProps,
  selectRef,
  disableClick,
  onChange,
  externalDropdownRef,
  closeOnSelect,
  searchLabel = "Search options",
  ...props
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [selectedOption, setSelectedOption] = useState<TypeValue | null>(
    value !== undefined ? value : multiple ? [] : null
  );

  useEffect(() => {
    if (value === undefined) return;
    setSelectedOption(value);
  }, [value]);

  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const optionId = (index: number) => `${baseId}-option-${index}`;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const msInputRef = useRef<HTMLInputElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useImperativeHandle(
    externalDropdownRef ?? { current: null },
    () => dropdownRef.current as HTMLDivElement
  );

  const { targetPosition, calculatePosition } = useAdaptivePosition({
    containerRef,
    targetRef: dropdownRef,
    initialPlacement: placement,
    matchWidth: true,
  });

  useLayoutEffect(() => {
    if (isOpen && containerRef.current && dropdownRef.current) {
      calculatePosition();
    }
  }, [isOpen, options, groups, calculatePosition]);

  // Follow the trigger while open (scroll, resize, parent layout shifts).
  useAutoUpdatePosition(isOpen, containerRef, calculatePosition, dropdownRef);

  // ─── option helpers ──────────────────────────────────────────────────────────

  const allOptions = useMemo((): TypeOptionItem[] => {
    if (groups) return groups.flatMap((g) => g.items);
    return options;
  }, [groups, options]);

  const getLabelByValue = (val: string | number): string => {
    const found = allOptions.find((o) => typeof o === "object" && o.value === val);
    return found ? getOptionLabel(found) : String(val);
  };

  const isLabeled = allOptions.length > 0 && typeof allOptions[0] === "object";

  const hasValue = (): boolean => {
    if (multiple) return Array.isArray(selectedOption) && selectedOption.length > 0;
    return selectedOption !== null && selectedOption !== undefined && selectedOption !== "";
  };

  const filterOption = (opt: TypeOptionItem): boolean => {
    if (!searchQuery) return true;
    return getOptionLabel(opt).toLowerCase().includes(searchQuery.toLowerCase());
  };

  const isSelected = (optionValue: string | number) =>
    multiple
      ? Array.isArray(selectedOption) && selectedOption.includes(optionValue)
      : selectedOption === optionValue;

  const isMaxReached =
    multiple && !!maxCount && Array.isArray(selectedOption) && selectedOption.length >= maxCount;

  const isOptionDisabled = (optionValue: string | number) =>
    isMaxReached && !isSelected(optionValue);

  // Flat list of the currently visible options (keyboard navigation order).
  const visibleOptions = useMemo(
    () => allOptions.filter(filterOption),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allOptions, searchQuery]
  );

  // ─── open / close ──────────────────────────────────────────────────────────

  const close = useCallback(() => {
    setIsOpen(false);
    setSearchQuery("");
    setActiveIndex(-1);
  }, []);

  const open = useCallback(() => setIsOpen(true), []);

  useEffect(() => {
    if (!isOpen) return;
    // Highlight the selected option (or the first one) when opening.
    const selectedIdx = visibleOptions.findIndex((o) => isSelected(getOptionValue(o)));
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : visibleOptions.length ? 0 : -1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setActiveIndex((idx) =>
      idx >= visibleOptions.length
        ? visibleOptions.length - 1
        : idx < 0 && visibleOptions.length
          ? 0
          : idx
    );
  }, [visibleOptions.length, isOpen]);

  // Keep the highlighted option scrolled into view.
  useEffect(() => {
    if (!isOpen || activeIndex < 0) return;
    document.getElementById(optionId(activeIndex))?.scrollIntoView?.({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, isOpen]);

  // Escape closes only the top-most overlay (e.g. this dropdown, not the modal it is in).
  useEscapeKey(isOpen, () => close());

  // ─── selection handlers ───────────────────────────────────────────────────────

  const shouldCloseOnSelect = closeOnSelect ?? !multiple;

  const handleOptionSelect = (option: string | number) => {
    if (multiple) {
      const current = Array.isArray(selectedOption) ? selectedOption : [];
      const alreadySelected = current.includes(option);
      // Respect maxCount: never add beyond the limit.
      if (!alreadySelected && maxCount && current.length >= maxCount) return;
      const updated = alreadySelected
        ? current.filter((el) => el !== option)
        : [...current, option];
      setSelectedOption(updated);
      onChange?.(updated);
    } else {
      setSelectedOption(option);
      onChange?.(option);
    }
    if (shouldCloseOnSelect) close();
  };

  const addFreeformTag = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const current = Array.isArray(selectedOption) ? selectedOption : [];
    if (!current.includes(trimmed)) {
      if (maxCount && current.length >= maxCount) return;
      const updated = [...current, trimmed];
      setSelectedOption(updated);
      onChange?.(updated);
    }
    setSearchQuery("");
    if (msInputRef.current) msInputRef.current.value = "";
  };

  const clear = () => {
    setSelectedOption(multiple ? [] : null);
    onChange?.(multiple ? [] : "");
    close();
  };

  const toggleDropdown = (toggleValue?: boolean) => {
    const next = typeof toggleValue === "undefined" ? !isOpen : toggleValue;
    if (next) open();
    else close();
  };

  useImperativeHandle(selectRef, () => ({
    toggleDropdown,
    clear,
  }));

  const handleOnClick = () => {
    if (disabled || disableClick) return;
    toggleDropdown();
    if (multiple) setTimeout(() => msInputRef.current?.focus(), 0);
  };

  const handleClear = (e: MouseEvent) => {
    e.stopPropagation();
    clear();
  };

  const handleSelectAll = () => {
    let all = allOptions.map(getOptionValue);
    if (maxCount) all = all.slice(0, maxCount);
    setSelectedOption(all);
    onChange?.(all);
  };

  // ─── keyboard ─────────────────────────────────────────────────────────────────

  const moveActive = (delta: number) => {
    if (!visibleOptions.length) return;
    setActiveIndex((idx) => {
      let next = idx;
      for (let i = 0; i < visibleOptions.length; i++) {
        next = (next + delta + visibleOptions.length) % visibleOptions.length;
        if (!isOptionDisabled(getOptionValue(visibleOptions[next]))) return next;
      }
      return idx;
    });
  };

  const selectActive = () => {
    const opt = visibleOptions[activeIndex];
    if (!opt) return false;
    const optionValue = getOptionValue(opt);
    if (!isOptionDisabled(optionValue)) handleOptionSelect(optionValue);
    return true;
  };

  /** Shared keyboard handling for the combobox element (trigger or search input). */
  const handleNavigationKey = (e: KeyboardEvent<HTMLElement>, typing: boolean) => {
    if (disabled) return;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!isOpen) open();
        else moveActive(1);
        break;
      case "ArrowUp":
        e.preventDefault();
        if (!isOpen) open();
        else moveActive(-1);
        break;
      case "Home":
        if (isOpen && !typing) {
          e.preventDefault();
          setActiveIndex(0);
        }
        break;
      case "End":
        if (isOpen && !typing) {
          e.preventDefault();
          setActiveIndex(visibleOptions.length - 1);
        }
        break;
      case "Enter":
        if (!isOpen) {
          e.preventDefault();
          open();
        } else if (selectActive()) {
          e.preventDefault();
        }
        break;
      case " ":
        if (typing) break;
        e.preventDefault();
        if (!isOpen) open();
        else selectActive();
        break;
      case "Tab":
        if (isOpen) close();
        break;
    }
  };

  const handleFreeformKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const val = (e.target as HTMLInputElement).value;
    if (allowFreeform && (e.key === "Enter" || e.key === ",") && val.trim()) {
      e.preventDefault();
      addFreeformTag(val);
      return;
    }
    if (e.key === "Backspace" && !val && Array.isArray(selectedOption) && selectedOption.length) {
      const updated = selectedOption.slice(0, -1);
      setSelectedOption(updated);
      onChange?.(updated);
      return;
    }
    handleNavigationKey(e, true);
  };

  // Single searchable mode: move focus into the search input when the dropdown opens and
  // back to the trigger when it closes.
  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (multiple || !searchable) return;
    if (isOpen) {
      wasOpenRef.current = true;
      const raf = requestAnimationFrame(() => searchInputRef.current?.focus());
      return () => cancelAnimationFrame(raf);
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      const active = document.activeElement;
      if (!active || active === document.body) containerRef.current?.focus();
    }
  }, [isOpen, searchable, multiple]);

  // ─── displayer (single mode) ─────────────────────────────────────────────────

  const getDisplayer = (): string => {
    if (!hasValue()) return placeholder;
    if (isLabeled) return getLabelByValue(selectedOption as string | number);
    return String(selectedOption);
  };

  // ─── option list renderer ─────────────────────────────────────────────────────

  const renderOptions = (items: TypeOptionItem[]) => {
    const filtered = items.filter(filterOption);
    if (!filtered.length) return null;
    return filtered.map((option) => {
      const optionValue = getOptionValue(option);
      const index = visibleOptions.indexOf(option);
      return (
        <SelectOption
          id={optionId(index)}
          disabled={isOptionDisabled(optionValue)}
          key={optionValue.toString()}
          multiple={multiple}
          option={option}
          selected={isSelected(optionValue)}
          active={index === activeIndex}
          onMouseEnter={() => setActiveIndex(index)}
          // Keep focus on the combobox when clicking an option.
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => handleOptionSelect(optionValue)}
          {...optionProps}
        />
      );
    });
  };

  const ariaLabelProp = props["aria-label"] as string | undefined;
  const ariaLabelledBy = props["aria-labelledby"] as string | undefined;
  const ariaLabel = ariaLabelProp ?? (ariaLabelledBy ? undefined : placeholder || "Select");

  const renderDropdownContent = () => {
    const showAddNew =
      allowFreeform &&
      multiple &&
      !!searchQuery.trim() &&
      !allOptions.find(
        (o) => getOptionLabel(o).toLowerCase() === searchQuery.trim().toLowerCase()
      );

    const isEmpty = !showAddNew && visibleOptions.length === 0;

    return (
      <div
        id={listboxId}
        role="listbox"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-multiselectable={multiple || undefined}
        tabIndex={-1}
        className={styles.optionList}
      >
        {showAddNew && (
          <div
            role="option"
            aria-selected={false}
            className={styles.addNewRow}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => addFreeformTag(searchQuery)}
          >
            <div className={styles.addNewIcon}>
              <Icon name="plus" size="sm" />
            </div>
            <span>
              Add &ldquo;<strong>{searchQuery.trim()}</strong>&rdquo;
            </span>
          </div>
        )}

        {isEmpty && (
          <div
            role="option"
            aria-selected={false}
            aria-disabled="true"
            className={styles.emptyState}
          >
            No results
          </div>
        )}

        {groups
          ? groups.map((group, gi) => {
              const groupItems = renderOptions(group.items);
              if (!groupItems) return null;
              const labelId = `${baseId}-group-${gi}`;
              return (
                <div key={gi} role="group" aria-labelledby={labelId}>
                  {gi > 0 && <div className={styles.groupDivider} />}
                  <div id={labelId} className={styles.groupLabel}>
                    {group.label}
                  </div>
                  {groupItems}
                </div>
              );
            })
          : renderOptions(allOptions)}
      </div>
    );
  };

  // ─── footer ───────────────────────────────────────────────────────────────────

  const renderFooter = () => {
    if (!showFooter) return null;
    const count = Array.isArray(selectedOption) ? selectedOption.length : hasValue() ? 1 : 0;
    return (
      <div className={styles.footer}>
        {multiple && (
          <button type="button" className={styles.selectAll} onClick={handleSelectAll}>
            Select all
          </button>
        )}
        <span className={styles.countBadge}>{count} selected</span>
        {multiple && (
          <button type="button" className={styles.clearAll} onClick={clear}>
            Clear all
          </button>
        )}
      </div>
    );
  };

  const dropdownStyle: React.CSSProperties = {
    ...targetPosition,
    // Hidden until positioned, to avoid a flash at the top-left corner.
    visibility: targetPosition ? undefined : "hidden",
  };

  const renderDropdown = (search?: React.ReactNode) =>
    isOpen && (
      <Portal
        onClickOutside={() => {
          if (!disableClick) close();
        }}
        additionalRefs={[containerRef, dropdownRef]}
      >
        <FlexElement
          ref={dropdownRef}
          style={dropdownStyle}
          className={cx(popupClassName, styles.selectDropdown)}
          direction="vertical"
          alignment="leftTop"
          gap={0}
        >
          {search}
          {renderDropdownContent()}
          {renderFooter()}
        </FlexElement>
      </Portal>
    );

  const activeDescendant = isOpen && activeIndex >= 0 ? optionId(activeIndex) : undefined;

  // ─── multiselect trigger ─────────────────────────────────────────────────────

  if (multiple) {
    const tags = Array.isArray(selectedOption) ? (selectedOption as (string | number)[]) : [];
    const dimensionXStyle: React.CSSProperties =
      props.dimensionX === "fill"
        ? { width: "100%" }
        : props.dimensionX === "hug"
          ? { width: "max-content" }
          : typeof props.dimensionX === "number"
            ? { width: `${props.dimensionX}px` }
            : {};

    return (
      <>
        <div
          ref={containerRef as RefObject<HTMLDivElement>}
          onClick={handleOnClick}
          style={{ ...dimensionXStyle, ...props.style }}
          aria-disabled={disabled || undefined}
          className={cx(
            props.className,
            styles.multiTrigger,
            isOpen && styles.open,
            disabled && styles.disabled
          )}
        >
          {tags.map((v) => {
            const tagLabel = isLabeled ? getLabelByValue(v) : String(v);
            return (
              <Chip
                key={v.toString()}
                label={tagLabel}
                deleteLabel={`Remove ${tagLabel}`}
                onDelete={(e?: MouseEvent) => {
                  e?.stopPropagation();
                  const updated = tags.filter((t) => t !== v);
                  setSelectedOption(updated);
                  onChange?.(updated);
                }}
              />
            );
          })}
          <input
            ref={msInputRef}
            className={styles.msInput}
            role="combobox"
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            aria-expanded={isOpen}
            aria-controls={isOpen ? listboxId : undefined}
            aria-haspopup="listbox"
            aria-autocomplete="list"
            aria-activedescendant={activeDescendant}
            placeholder={tags.length === 0 ? placeholder : ""}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (!isOpen) open();
            }}
            onKeyDown={handleFreeformKey}
            disabled={disabled}
          />
          <div className={styles.msControls} onClick={(e) => e.stopPropagation()}>
            {clearable && hasValue() && (
              <button
                type="button"
                aria-label="Clear selection"
                className={cx(styles.msCtrlBtn, styles.clearBtn)}
                onClick={handleClear}
                tabIndex={-1}
              >
                <Icon name="close" size="sm" />
              </button>
            )}
            <div className={styles.msSep} />
            <button
              type="button"
              aria-label={isOpen ? "Close options" : "Open options"}
              className={cx(styles.msCtrlBtn, styles.arrowBtn)}
              onClick={(e) => {
                e.stopPropagation();
                handleOnClick();
              }}
              tabIndex={-1}
            >
              <Icon name="chevronDown" size="sm" className={isOpen ? styles.arrowOpen : ""} />
            </button>
          </div>
        </div>

        {renderDropdown()}
      </>
    );
  }

  // ─── single select trigger ────────────────────────────────────────────────────

  // One search input only (inside the dropdown); the trigger keeps showing the value.
  const searchInput = searchable ? (
    <div className={styles.searchRow}>
      <Icon name="magnify" size="sm" />
      <Input
        ref={searchInputRef}
        className={styles.searchInput}
        placeholder="Search…"
        aria-label={searchLabel}
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={activeDescendant}
        value={searchQuery}
        onKeyDown={(e) => handleNavigationKey(e, true)}
        onChange={(e) => setSearchQuery(e.target.value)}
      />
    </div>
  ) : undefined;

  return (
    <>
      <FluidContainer
        ref={containerRef}
        onClick={handleOnClick}
        dimensionX="fill"
        dimensionY={36}
        role="combobox"
        tabIndex={disabled ? -1 : 0}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        aria-activedescendant={searchable ? undefined : activeDescendant}
        aria-disabled={disabled || undefined}
        {...props}
        aria-label={ariaLabel}
        onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
          props.onKeyDown?.(e);
          if (e.defaultPrevented || disableClick) return;
          handleNavigationKey(e, false);
        }}
        prefix={
          prefixIcon
            ? {
                children: <Icon name={prefixIcon} />,
                className: styles.prefixSlot,
                alignment: "center",
                dimensionX: "hug",
              }
            : props.prefix
        }
        root={{
          children: (
            <Text
              style={props.root?.style}
              className={cx(
                props.root?.className,
                styles.displayer,
                !hasValue() && styles.placeholder
              )}
            >
              {getDisplayer()}
            </Text>
          ),
          dimensionX: "fill",
          alignment: "leftCenter",
        }}
        suffix={{
          children: (
            <div className={styles.suffixGroup}>
              {clearable && hasValue() && !disabled && (
                <button
                  type="button"
                  aria-label="Clear selection"
                  className={cx(styles.arrowBtn, styles.clearBtn)}
                  onClick={handleClear}
                  tabIndex={-1}
                >
                  <Icon name="close" size="sm" />
                </button>
              )}
              <div className={styles.arrowSep} />
              <div className={cx(styles.arrowBtn, isOpen && styles.arrowBtnOpen)}>
                <Icon name="chevronDown" size="sm" className={isOpen ? styles.arrowOpen : ""} />
              </div>
            </div>
          ),
          dimensionX: "hug",
          alignment: "rightCenter",
        }}
        className={cx(props.className, styles.container, disabled && styles.disabled)}
      />

      {renderDropdown(searchInput)}
    </>
  );
};

export default memo(Select);
