import React, { FC, memo, ReactNode, useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import styles from "./Map.module.scss";
import Icon from "../icon/Icon";
import L, { LeafletMouseEvent } from "leaflet";
import ReactDOMServer from "react-dom/server";
import { cx } from "@utils/cx";

export type TypeCoordinates = {
  lat: number;
  lng: number;
};

export type MapClickHandlerProps = {
  onMapClick: (coords: TypeCoordinates) => void;
};

export type TypeMapProps = {
  coordinates?: TypeCoordinates;
  markerIcon?: {
    icon?: ReactNode;
    iconContainerClassName?: string;
    /** Marker icon size in px (default [24, 24]). */
    iconSize?: [number, number];
    /** Point of the icon that sits on the coordinates (default: bottom centre). */
    iconAnchor?: [number, number];
  };
  /** Accessible name of the marker. */
  markerLabel?: string;
  /** Click on the map moves the marker and calls onChange (default true). */
  clickToPlace?: boolean;
  scrollWheelZoom?: boolean;
  zoom?: number;
  className?: string;
  onChange?: (coordinates: TypeCoordinates) => void;
};

function normalizeLongitude(lng: number) {
  return ((((lng + 180) % 360) + 360) % 360) - 180;
}

const MapClickHandler = ({ onMapClick }: MapClickHandlerProps) => {
  useMapEvents({
    click: (event: LeafletMouseEvent) => {
      onMapClick(event.latlng);
    },
  });
  return null;
};

/** Keeps the map view centred on the controlled coordinates. */
const RecenterOnChange = ({ position }: { position: TypeCoordinates }) => {
  const map = useMap();
  useEffect(() => {
    const center = map.getCenter();
    if (center.lat !== position.lat || center.lng !== position.lng) {
      map.panTo(position);
    }
  }, [map, position.lat, position.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
};

const DEFAULT_COORDINATES: TypeCoordinates = { lat: 51.505, lng: -0.09 };

function isValidCoordinates(c: unknown): c is TypeCoordinates {
  return (
    c !== null &&
    typeof c === "object" &&
    typeof (c as TypeCoordinates).lat === "number" &&
    typeof (c as TypeCoordinates).lng === "number" &&
    !isNaN((c as TypeCoordinates).lat) &&
    !isNaN((c as TypeCoordinates).lng)
  );
}

const Map: FC<TypeMapProps> = ({
  coordinates,
  markerIcon,
  scrollWheelZoom = true,
  zoom = 13,
  className,
  onChange,
  markerLabel = "Selected location",
  clickToPlace = true,
}) => {
  const iconSize = markerIcon?.iconSize ?? [24, 24];
  const iconAnchor = markerIcon?.iconAnchor ?? [iconSize[0] / 2, iconSize[1]];
  const icon = useMemo(
    () =>
      L.divIcon({
        className: cx(styles.icon, markerIcon?.iconContainerClassName),
        html: ReactDOMServer.renderToString(markerIcon?.icon || <Icon name="mapMarker" />),
        iconSize,
        iconAnchor,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [markerIcon?.icon, markerIcon?.iconContainerClassName, iconSize[0], iconSize[1], iconAnchor[0], iconAnchor[1]]
  );

  const [position, setPosition] = useState<TypeCoordinates>(
    isValidCoordinates(coordinates) ? coordinates : DEFAULT_COORDINATES
  );
  // Without coordinates the map only centres on a default view; it must not
  // pretend a location was chosen by drawing a marker there.
  const [hasPosition, setHasPosition] = useState(isValidCoordinates(coordinates));

  // Follow the `coordinates` prop after mount (it used to be read only once).
  useEffect(() => {
    if (!isValidCoordinates(coordinates)) return;
    setHasPosition(true);
    setPosition((prev) =>
      prev.lat === coordinates.lat && prev.lng === coordinates.lng ? prev : coordinates
    );
  }, [coordinates?.lat, coordinates?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleMapClick = (latlng: TypeCoordinates) => {
    setPosition(latlng);
    setHasPosition(true);
    const lat = latlng.lat;
    const lng = normalizeLongitude(latlng.lng);
    onChange?.({ lat, lng });
  };
  return (
    <MapContainer
      center={position!}
      zoom={zoom}
      scrollWheelZoom={scrollWheelZoom}
      className={cx(styles.map, className)}
      worldCopyJump={true}
      maxBoundsViscosity={1.0}
      maxBounds={[
        [-90, -180],
        [90, 180],
      ]}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        // OSM tile usage policy requires visible attribution.
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        className={styles.tileLayer}
      />
      {hasPosition && <Marker position={position} icon={icon} title={markerLabel} alt={markerLabel} />}
      {hasPosition && <RecenterOnChange position={position} />}
      {clickToPlace && <MapClickHandler onMapClick={handleMapClick} />}
    </MapContainer>
  );
};

export default memo(Map);
