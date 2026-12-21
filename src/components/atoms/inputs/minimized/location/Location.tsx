import React, { ReactNode, useEffect, useState } from "react";
import { cx } from "@utils/cx";
import { TypeFlexElement } from "@atoms/flex-element/FlexElement";
import styles from "./Location.module.scss";
import Popover from "@atoms/popover/Popover";
import FluidContainer, { TypeFluidContainer } from "@atoms/fluid-container/FluidContainer";
import locationIcon from "../../../../../assets/images/location.png";
import Map, { TypeMapProps } from "@atoms/map/Map";

type ChildrenProps = Omit<TypeFluidContainer, "prefix" | "root" | "suffix"> & {
  prefix?: TypeFlexElement;
  root?: Omit<TypeFlexElement, "children">;
  suffix?: TypeFlexElement;
};

export type TypeMinimizedLocationInput = {
  contentProps?: TypeFlexElement;
  childrenProps?: ChildrenProps;
  containerProps?: TypeFlexElement;
  mapProps?: TypeMapProps;
  icon?: ReactNode;
  /** Accessible name of the coordinates text field. */
  inputAriaLabel?: string;
};

const MinimizedLocationInput = ({
  contentProps,
  mapProps,
  icon,
  childrenProps,
  containerProps,
  inputAriaLabel = "Coordinates (lat, lng)",
  ...props
}: TypeMinimizedLocationInput) => {
  const DEFAULT_COORDINATES = { lat: 51.505, lng: -0.09 };

  const getCoordinates = () => {
    const coords = mapProps?.coordinates;
    if (coords?.lat === undefined || coords?.lng === undefined) {
      return DEFAULT_COORDINATES;
    }
    return coords;
  };

  const formatDisplayValue = () => {
    const coords = mapProps?.coordinates;
    if (coords?.lat === undefined || coords?.lng === undefined) {
      return "";
    }
    return `${coords.lat} , ${coords.lng}`;
  };

  const [value, setValue] = useState<string>(formatDisplayValue());

  // Re-sync when the coordinate *values* change (not on every new object identity).
  useEffect(() => {
    setValue(formatDisplayValue());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapProps?.coordinates?.lat, mapProps?.coordinates?.lng]);

  // onChange only fires on user input — never on mount.
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;

    const coordinatePattern = /^-?\d*\.?\d*\s*,\s*-?\d*\.?\d*$/;
    if (inputValue !== "" && !coordinatePattern.test(inputValue)) return;
    setValue(inputValue);

    const coordinates = inputValue.split(",");
    if (coordinates.length === 2) {
      const lat = Number.parseFloat(coordinates[0].trim());
      const lng = Number.parseFloat(coordinates[1].trim());
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        mapProps?.onChange?.({ lat, lng });
      }
    }
  };

  const mapCoordinates = getCoordinates();
  const coordinatesKey = `${mapCoordinates.lat}-${mapCoordinates.lng}`;

  return (
    <Popover
      content={<Map key={coordinatesKey} {...mapProps} coordinates={mapCoordinates} />}
      contentProps={{ dimensionX: 500, dimensionY: 500, ...contentProps }}
      containerProps={{ dimensionX: "fill", alignment: "leftCenter", ...props }}
    >
      <FluidContainer
        dimensionX="fill"
        dimensionY="fill"
        {...childrenProps}
        prefix={{
          children: childrenProps?.prefix?.children || icon || (
            <img src={locationIcon} alt="location" className={styles.icon} />
          ),
          className: styles.iconContainer,
        }}
        root={{
          children: (
            <input
              value={value}
              onChange={handleChange}
              placeholder="lat , lng"
              aria-label={inputAriaLabel}
              className={styles.input}
            />
          ),
          dimensionX: "fill",
          dimensionY: "fill",
          className: childrenProps?.root?.className,
        }}
        className={cx(styles.container, childrenProps?.className)}
      />
    </Popover>
  );
};

export default MinimizedLocationInput;
