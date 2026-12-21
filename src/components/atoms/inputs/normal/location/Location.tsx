import React, { FC, memo, useState, useCallback, useEffect, useId } from "react";
import { cx } from "@utils/cx";
import styles from "./Location.module.scss";
import Map, { TypeCoordinates } from "@atoms/map/Map";

export type TypeLocationInput = {
  coordinates?: TypeCoordinates;
  title?: string;
  onChange?: (coordinates: TypeCoordinates) => void;
  className?: string;
  /** Show the small type badge next to the title (hidden by default). */
  showTypeBadge?: boolean;
};

const LocationInput: FC<TypeLocationInput> = ({
  coordinates,
  title = "Location Coords",
  onChange,
  className,
  showTypeBadge = false,
}) => {
  const id = useId();
  const titleId = `${id}-title`;
  const [lat, setLat] = useState<string>(coordinates?.lat?.toString() ?? "");
  const [lng, setLng] = useState<string>(coordinates?.lng?.toString() ?? "");

  // Keep the text fields in sync with the `coordinates` prop (e.g. map clicks, external resets),
  // without clobbering a partially typed value that parses to the same number.
  useEffect(() => {
    const next = coordinates?.lat?.toString() ?? "";
    setLat((prev) => (parseFloat(prev) === coordinates?.lat ? prev : next));
  }, [coordinates?.lat]);
  useEffect(() => {
    const next = coordinates?.lng?.toString() ?? "";
    setLng((prev) => (parseFloat(prev) === coordinates?.lng ? prev : next));
  }, [coordinates?.lng]);

  const handleLatChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      setLat(val);
      const num = parseFloat(val);
      if (!isNaN(num)) onChange?.({ lat: num, lng: parseFloat(lng) || 0 });
    },
    [lng, onChange]
  );

  const handleLngChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      setLng(val);
      const num = parseFloat(val);
      if (!isNaN(num)) onChange?.({ lat: parseFloat(lat) || 0, lng: num });
    },
    [lat, onChange]
  );

  return (
    <div className={cx(styles.field, className)} role="group" aria-labelledby={titleId}>
      <div className={styles.fieldHead}>
        <div className={styles.fieldName} id={titleId}>
          <svg width="10" height="10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          {title}
        </div>
        {showTypeBadge && <span className={styles.fieldType}>location</span>}
      </div>

      <Map
        coordinates={coordinates?.lat != null && coordinates?.lng != null ? coordinates : undefined}
        onChange={onChange}
        className={styles.map}
        scrollWheelZoom={false}
      />

      <div className={styles.coordsRow}>
        <input
          className={styles.coordInput}
          placeholder="Latitude"
          aria-label={`${title} latitude`}
          inputMode="decimal"
          value={lat}
          onChange={handleLatChange}
        />
        <input
          className={styles.coordInput}
          placeholder="Longitude"
          aria-label={`${title} longitude`}
          inputMode="decimal"
          value={lng}
          onChange={handleLngChange}
        />
      </div>
    </div>
  );
};

export default memo(LocationInput);
