import { TypeCoordinates } from "../components/atoms/map/Map";
import { ReactNode } from "react";
import StringInput from "../components/atoms/inputs/normal/string/String";
import NumberInput from "../components/atoms/inputs/normal/number/Number";
import TextAreaInput from "../components/atoms/inputs/normal/text-area/TextArea";
import DateInput from "../components/atoms/inputs/normal/date/Date";
import BooleanInput from "../components/atoms/inputs/normal/boolean/Boolean";
import ColorInput from "../components/atoms/inputs/normal/color/Color";
import StorageInput from "../components/atoms/inputs/normal/storage/Storage";
import MultipleSelectionInput from "../components/atoms/inputs/normal/multiple-selection/MultipleSelection";
import LocationInput from "../components/atoms/inputs/normal/location/Location";
import RichTextInput from "../components/atoms/inputs/normal/rich-text/RichText";
import ObjectInput from "../components/atoms/inputs/normal/object/ObjectInput";
import ArrayInput from "../components/atoms/inputs/normal/array/ArrayInput";
import { utils } from "utils";
import ChipInput, { TypeChipInput } from "@molecules/chip/ChipInput";
import Text from "../components/atoms/text/Text";
import { IconName, Select, FlexElement, TypeLabeledValue, TypeSwitch } from "index.export";

// TODO: This type is overly complex and combines properties for multiple input types.
//       It should be split into separate types for each input type (e.g., TypeStringInputProperties, TypeNumberInputProperties, etc.).
//       Each specific type should only include the relevant properties for that input type.
//       This will improve type safety, readability, and maintainability.
export type TypeProperties = {
  [key: string]: {
    /** A built-in type, or any type the app registers through `typeOverrides`. */
    type: TypeInputType | (string & {});
    title: string;
    description?: string;
    options?: TypeOptions;
    enum?: (string | number)[];
    default?: TypeValueType;
    items?: TypeArrayItems;
    minItems?: number;
    maxItems?: number;
    locationType?: string;
    className?: string;
    properties?: TypeProperties;
    renderCondition?: { field: string; equals: any } | { field: string; notEquals: any };
    getOptions?: () => Promise<TypeLabeledValue[]>;
    loadMoreOptions?: () => Promise<TypeLabeledValue[]>;
    searchOptions?: (value: string) => Promise<TypeLabeledValue[]>;
    totalOptionsLength?: number;
    size?: TypeSwitch["size"];
    valueType?: TypeChipInput["valueType"];
    error?: TypeInputRepresenterError | string;
    id?: string;
    icon?: IconName;
    placeholder?: string;
    /** For string fields: the native input type, e.g. "password" to mask the value. */
    inputType?: "text" | "password" | "email" | "url";
    popupClassName?: string;
    /** Any other keys are passed through to the renderer (for app-registered types). */
    [extra: string]: unknown;
  };
};

export type TypeValueType =
  | string
  | number
  | boolean
  | string[]
  | number[]
  | boolean[]
  | TypeRepresenterValue
  | TypeRepresenterValue[];

export type TypeRepresenterValue = {
  [key: string]: TypeValueType | TypeRepresenterValue;
};

export type TypeInputType =
  | "string"
  | "number"
  | "textarea"
  | "date"
  | "boolean"
  | "color"
  | "storage"
  | "multiselect"
  | "location"
  | "richtext"
  | "object"
  | "array"
  | "chip"
  | "select"
  | "json";

type TypeOptions = {
  position?: "top" | "bottom" | "left" | "right";
  index?: boolean;
};

export type TypeArrayItems = {
  title?: string;
  type: TypeInputType;
  properties: TypeProperties;
  enum?: (number | string)[];
};

export type TypeChangeEvent<T> = {
  key: string;
  value: T;
};

export type TypeInputProps<T> = {
  /**
   * Property key. Non-enumerable, so `<Comp {...props} />` in a typeOverride doesn't spread a
   * `key` prop into JSX (React warning); read it as `props.key` or `props.fieldKey`.
   */
  key: string;
  /** Same as `key` (enumerable). */
  fieldKey?: string;
  title: string;
  description: string;
  value?: T;
  className?: string;
  onChange?: ({ key, value }: TypeChangeEvent<T>) => void;
  size?: TypeSwitch["size"];
  icon?: IconName;
  placeholder?: string;
  inputType?: "text" | "password" | "email" | "url";
};

export type TypeInputRepresenterError = {
  [key: string]: string | TypeInputRepresenterError;
};

type TypeObjectInputProps<T> = {
  key?: string;
  properties?: TypeProperties;
  errors?: TypeInputRepresenterError | string | null;
} & TypeInputProps<T>;

type TypeSelectInputProps<T extends string | number> = {
  enum?: T[];
} & TypeInputProps<T>;

type TypeNumberInput = {
  enum?: number[];
} & TypeInputProps<number | undefined>;

type TypeMultiSelectInputProps<T extends string | number> = {
  enum?: T[];
} & TypeInputProps<T[]>;

type TypeArrayInputProps<T> = {
  minItems?: number;
  maxItems?: number;
  items?: TypeArrayItems;
  errors?: TypeInputRepresenterError | string | null;
} & TypeInputProps<T[]>;


type TypeChipInputProps<T> = {
  valueType?: TypeChipInput["valueType"];
} & TypeInputProps<T>;

export type TypeInputTypeMap = {
  string: (props: TypeSelectInputProps<string>) => ReactNode;
  number: (props: TypeNumberInput) => ReactNode;
  textarea: (props: TypeInputProps<string>) => ReactNode;
  date: (props: TypeInputProps<Date | string | null>) => ReactNode;
  boolean: (props: TypeInputProps<boolean>) => ReactNode;
  color: (props: TypeInputProps<string>) => ReactNode;
  storage: (props: TypeInputProps<string>) => ReactNode;
  multiselect: (props: TypeMultiSelectInputProps<string | number>) => ReactNode;
  location: (props: TypeInputProps<TypeCoordinates | utils.api.TypeLocation>) => ReactNode;
  richtext: (props: TypeInputProps<string>) => ReactNode;
  object: (props: TypeObjectInputProps<TypeRepresenterValue>) => ReactNode;
  array: (props: TypeArrayInputProps<TypeValueType>) => ReactNode;
  chip: (props: TypeChipInputProps<string[] | number[]>) => ReactNode;
  select: (props: TypeSelectInputProps<string>) => ReactNode;
  json: (props: TypeInputProps<any>) => ReactNode;
};

const types: TypeInputTypeMap = {
  string: (props) => (
    <StringInput
      label={props.title}
      description={props.description}
      inputContainerClassName={props.className}
      value={props.value}
      options={props.enum}
      onChange={(value) => {
        props.onChange?.({ key: props.key, value });
      }}
      inputProps={{
        ...(props.placeholder ? { placeholder: props.placeholder } : {}),
        ...(props.inputType
          ? {
              type: props.inputType,
              ...(props.inputType === "password" ? { autoComplete: "new-password" } : {}),
            }
          : {}),
      }}
    />
  ),
  number: (props) => (
    <NumberInput
      label={props.title}
      description={props.description}
      inputContainerClassName={props.className}
      value={props.value}
      options={props.enum}
      onChange={(value) => props.onChange?.({ key: props.key, value })}
    />
  ),
  textarea: (props) => (
    <TextAreaInput
      title={props.title}
      containerProps={{ className: props.className }}
      value={props.value}
      onChange={(event) => props.onChange?.({ key: props.key, value: event.target.value })}
      icon={props.icon ?? "formatSize"}
      placeholder={props.placeholder}
    />
  ),
  date: (props) => (
    <DateInput
      label={props.title}
      description={props.description}
      inputContainerClassName={props.className}
      value={props.value}
      onChange={(value) => props.onChange?.({ key: props.key, value })}
      datePickerProps={{ showTime: true, format: "YYYY-MM-DD HH:mm:ss" }}
    />
  ),
  boolean: (props) => (
    <BooleanInput
      checked={props.value}
      label={props.title}
      description={props.description}
      dimensionX="fill"
      onChange={(value) => props.onChange?.({ key: props.key, value })}
      className={props.className}
    />
  ),
  color: (props) => (
    <ColorInput
      label={props.title}
      description={props.description}
      inputContainerClassName={props.className}
      value={props.value}
      onChange={(value) => props.onChange?.({ key: props.key, value })}
    />
  ),
  storage: (props) => (
    <StorageInput
      onUpload={() => { }}
      label={props.title}
      containerProps={{
        className: props.className,
      }}
    />
  ),
  multiselect: (props) => (
    <MultipleSelectionInput
      label={props.title}
      description={props.description}
      inputContainerClassName={props.className}
      value={props.value}
      options={props.enum}
      onChange={(value) => props.onChange?.({ key: props.key, value })}
    />
  ),
  location: (props) => {
    // GeoJSON Point values ({ type, coordinates: [lng, lat] }) are shown as { lat, lng } and
    // emitted back in the same GeoJSON shape. Don't mutate props.
    const isGeoJson = utils.api.isTypeLocation(props.value);
    const coordinates: TypeCoordinates | undefined = isGeoJson
      ? {
          lat: (props.value as utils.api.TypeLocation).coordinates[1],
          lng: (props.value as utils.api.TypeLocation).coordinates[0],
        }
      : (props.value as TypeCoordinates | undefined);

    const handleChangeLocation = (value: TypeCoordinates) => {
      const normalizedValue: utils.api.TypeLocation | TypeCoordinates = isGeoJson
        ? { type: "Point", coordinates: [value.lng, value.lat] }
        : value;
      props.onChange?.({ key: props.key, value: normalizedValue });
    };

    return (
      <LocationInput
        title={props.title}
        coordinates={coordinates as TypeCoordinates}
        onChange={handleChangeLocation}
        className={props.className}
      />
    );
  },
  richtext: (props) => (
    <RichTextInput
      headerProps={{ label: props.title, icon: "formatAlignCenter" }}
      value={props.value}
      onChange={(value) => props.onChange?.({ key: props.key, value })}
      className={props.className}
      placeHolder={props.placeholder}
    />
  ),
  object: (props) => {
    return (
      <ObjectInput
        properties={props.properties!}
        title={props.title}
        description={props.description}
        value={props.value}
        onChange={(value) => {
          props.onChange?.({ key: props.key, value });
        }}
        errors={props.errors as TypeInputRepresenterError}
        className={props.className}
      />
    );
  },
  array: (props) => {
    return (
      <ArrayInput
        title={props.title}
        description={props.description}
        value={props.value}
        onChange={(value) => props.onChange?.({ key: props.key, value })}
        minItems={props.minItems}
        maxItems={props.maxItems}
        items={props.items}
        propertyKey={props.key}
        errors={props.errors as TypeInputRepresenterError}
        className={props.className}
      />
    );
  },
  chip: (props) => {
    return (
      <ChipInput
        value={props.value ?? []}
        onChange={(value) => {
          props.onChange?.({ key: props.key, value });
        }}
        valueType={props.valueType}
        className={props.className}
      />
    );
  },
  select: (props) => {
    return (
      <FlexElement direction="vertical" gap={4} dimensionX="fill" alignment="leftTop">
        {props.title && (
          <Text size="small" variant="secondary" style={{ textAlign: "left" }}>{props.title}</Text>
        )}
        <Select
          options={props.enum as string[]}
          value={props.value}
          onChange={(value) => {
            props.onChange?.({ key: props.key, value: value as string });
          }}
          className={props.className}
          dimensionX="fill"
        />
      </FlexElement>
    );
  },
  json: (props) => {
    const stringified =
      props.value === undefined || props.value === null
        ? ""
        : typeof props.value === "string"
          ? props.value
          : JSON.stringify(props.value, null, 2);
    return (
      <TextAreaInput
        title={props.title}
        containerProps={{ className: props.className }}
        value={stringified}
        onChange={(event) => {
          const raw = event.target.value;
          let parsed: any = raw;
          try {
            parsed = JSON.parse(raw);
          } catch {
            parsed = raw;
          }
          props.onChange?.({ key: props.key, value: parsed });
        }}
        icon="fieldObject"
        placeholder={props.placeholder ?? "Enter JSON value\u2026"}
      />
    );
  },
};

type TypeUseInputRepresenter = {
  properties: TypeProperties;
  value?: TypeValueType | TypeRepresenterValue;
  error?: TypeInputRepresenterError;
  onChange?: (value: any) => void;
  containerClassName?: string;
  errorClassName?: string;
  /**
   * Replace built-in renderers or register new types (e.g. an app's "relation" field).
   * Custom renderers receive the common props plus every extra key of the property.
   */
  typeOverrides?: Partial<TypeInputTypeMap> & Record<string, (props: any) => ReactNode>;
};

// Keys the representer maps itself; any other property key is passed through to the renderer.
const KNOWN_KEYS = new Set([
  "type", "title", "description", "options", "enum", "default", "items", "minItems", "maxItems",
  "locationType", "className", "properties", "renderCondition", "size", "valueType", "error", "id",
  "icon", "placeholder", "inputType", "popupClassName",
]);

const extrasOf = (el: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(el).filter(([k]) => !KNOWN_KEYS.has(k)));

/** Adds `key` as a non-enumerable property (readable, but not spread into JSX). */
const withHiddenKey = <T extends object>(key: string, props: T): T & { key: string } => {
  Object.defineProperty(props, "key", { value: key, enumerable: false, writable: true });
  return props as T & { key: string };
};

const warned = new Set<string>();
/** Unknown types render nothing; warn once so a missing typeOverride is easy to spot. */
const warnUnknownType = (type: string) => {
  if (!warned.has(type)) {
    warned.add(type);
    console.warn(`useInputRepresenter: no renderer for type "${type}". Register it with typeOverrides.`);
  }
  return null;
};

const useInputRepresenter = ({
  properties,
  value,
  error,
  onChange,
  containerClassName,
  errorClassName,
  typeOverrides,
}: TypeUseInputRepresenter) => {
  const handleChange = (event: { key: string; value: any }) => {
    const base = typeof value === "object" && value !== null && !Array.isArray(value) ? value : {};
    const updatedValue: any = structuredClone(base);
    updatedValue[event.key] = event.value;
    onChange?.(updatedValue);
  };

  const effectiveTypes: Record<string, (props: any) => ReactNode> = typeOverrides
    ? { ...types, ...typeOverrides }
    : (types as unknown as Record<string, (props: any) => ReactNode>);
  const hasCustomStyles = Boolean(containerClassName || errorClassName);
  return Object.entries(properties).map(([key, el]) => {
    const isObject = typeof value === "object" && !Array.isArray(value);
    if (isObject && el.renderCondition) {
      const { field } = el.renderCondition;
      const currentFieldValue = value[field];

      const checkValues = (key: "equals" | "notEquals", negate = false) => {
        if (!(key in (el.renderCondition as {}))) return false;
        const condition = (el.renderCondition as unknown as { equals: any; notEquals: any })[key];
        const match = Array.isArray(condition)
          ? condition.includes(currentFieldValue)
          : currentFieldValue === condition;
        return negate ? match : !match;
      };

      if (checkValues("notEquals", true) || checkValues("equals")) {
        return null;
      }
    }

    const _value = isObject ? value[key] : value;
    const _error = error?.[key];

    return (
      <div
        style={hasCustomStyles ? undefined : { position: "relative", width: "100%" }}
        className={containerClassName}
        key={key}
        id={el.id ?? undefined}
      >
        {!effectiveTypes[el.type] && warnUnknownType(el.type)}
        {effectiveTypes[el.type]?.(withHiddenKey(key, {
          ...extrasOf(el as Record<string, unknown>),
          fieldKey: key,
          title: el.title,
          description: el.description!,
          //@ts-ignore
          value: _value,
          className: el.className,
          properties: el.properties,
          enum: el.enum ?? (el.items?.enum as any),
          minItems: el.minItems,
          maxItems: el.maxItems,
          items: el.items,
          onChange: (event: { key: string; value: unknown }) => handleChange(event),
          size: el.size,
          valueType: el.valueType,
          errors: typeof _error === "string" ? undefined : _error,
          icon: el.icon,
          placeholder: el.placeholder,
          inputType: el.inputType,
          popupClassName: el.popupClassName,
        }))}
        {_error && typeof _error === "string" && (
          <Text
            className={errorClassName}
            style={
              hasCustomStyles
                ? undefined
                : {
                  position: "absolute",
                  bottom: 0,
                  left: 0,
                  pointerEvents: "none",
                  whiteSpace: "nowrap",
                }
            }
            size="xsmall"
            variant="danger"
          >
            {_error}
          </Text>
        )}
      </div>
    );
  });
};

export default useInputRepresenter;
