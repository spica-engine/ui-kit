import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import Map, { type TypeCoordinates } from "./Map";
import Icon from "../icon/Icon";

const meta = {
  title: "Atoms/Map",
  component: Map,
  args: {
    coordinates: { lat: 41.0082, lng: 28.9784 },
    zoom: 13,
    scrollWheelZoom: true,
    onChange: fn(),
  },
  argTypes: {
    coordinates: { control: "object", description: "Marker / center position (kept in sync)" },
    markerLabel: { control: "text" },
    clickToPlace: { control: "boolean" },
    zoom: { control: { type: "range", min: 1, max: 18, step: 1 } },
    scrollWheelZoom: { control: "boolean" },
    markerIcon: { control: false },
    className: { control: "text" },
  },
  // Tiles come from tile.openstreetmap.org; assertions below never depend on them loading.
  decorators: [(Story) => <div style={{ width: 480, height: 320 }}><Story /></div>],
} satisfies Meta<typeof Map>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const container = await waitFor(() => {
      const el = canvasElement.querySelector<HTMLElement>(".leaflet-container");
      if (!el) throw new Error("map not mounted");
      return el;
    });
    await waitFor(() => expect(canvasElement.querySelector(".leaflet-marker-icon")).not.toBeNull());
    const marker = canvasElement.querySelector<HTMLElement>(".leaflet-marker-icon")!;
    // Marker is named, sized and anchored at its bottom centre; OSM attribution is visible.
    await expect(marker).toHaveAttribute("title", "Selected location");
    await expect(marker.style.width).toBe("24px");
    await expect(marker.style.marginTop).toBe("-24px");
    await expect(canvasElement.querySelector(".leaflet-control-attribution")).toBeVisible();
    // Clicking the map moves the marker and reports the coordinates.
    await userEvent.click(container);
    await waitFor(() => expect(args.onChange).toHaveBeenCalledTimes(1));
    const coords = (args.onChange as ReturnType<typeof fn>).mock.lastCall?.[0] as TypeCoordinates;
    await expect(typeof coords.lat).toBe("number");
    await expect(coords.lng).toBeGreaterThanOrEqual(-180);
    await expect(coords.lng).toBeLessThanOrEqual(180);
  },
};

export const DefaultCoordinates: Story = {
  name: "Without coordinates (default view, no marker until clicked)",
  args: { coordinates: undefined },
  play: async ({ canvasElement, args }) => {
    const container = await waitFor(() => {
      const el = canvasElement.querySelector<HTMLElement>(".leaflet-container");
      if (!el) throw new Error("map not mounted");
      return el;
    });
    // No location chosen yet: the map must not draw a marker at the fallback centre.
    await expect(canvasElement.querySelector(".leaflet-marker-icon")).toBeNull();
    await userEvent.click(container);
    await waitFor(() => expect(args.onChange).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(canvasElement.querySelector(".leaflet-marker-icon")).not.toBeNull());
  },
};

export const CustomMarker: Story = {
  args: {
    markerIcon: { icon: <Icon name="mapMarker" size={32} color="#ef4444" /> },
  },
};

export const ZoomedOut: Story = { args: { zoom: 3, scrollWheelZoom: false } };

/** Typical form usage: show the selected coordinates next to the map. */
export const WithReadout: Story = {
  render: (args) => {
    const [coords, setCoords] = useState(args.coordinates);
    return (
      <div style={{ height: "100%", display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ flex: 1 }}>
          <Map {...args} onChange={(c) => { setCoords(c); args.onChange?.(c); }} />
        </div>
        <code>
          {coords?.lat.toFixed(4)}, {coords?.lng.toFixed(4)}
        </code>
      </div>
    );
  },
};

/** The `coordinates` prop is followed after mount (controlled usage). */
export const ControlledCoordinates: Story = {
  render: (args) => {
    const [coords, setCoords] = useState<TypeCoordinates>({ lat: 41.0082, lng: 28.9784 });
    return (
      <div style={{ height: "100%", display: "flex", flexDirection: "column", gap: 8 }}>
        <button type="button" onClick={() => setCoords({ lat: 39.9334, lng: 32.8597 })}>
          Go to Ankara
        </button>
        <div style={{ flex: 1 }}>
          <Map {...args} coordinates={coords} />
        </div>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector(".leaflet-marker-icon")).not.toBeNull());
    const marker = () => canvasElement.querySelector<HTMLElement>(".leaflet-marker-icon")!;
    const tiles = () =>
      [...canvasElement.querySelectorAll<HTMLImageElement>(".leaflet-tile")].map((t) => t.src).sort().join("|");
    await waitFor(() => expect(tiles()).not.toBe(""));
    const tilesBefore = tiles();
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Go to Ankara" }));
    // The map moves to the new coordinates (a long jump resets the view instead of animating,
    // so compare the tiles shown rather than the marker's pixel offset) and keeps the marker centred.
    await waitFor(() => expect(tiles()).not.toBe(tilesBefore), { timeout: 3000 });
    await waitFor(() => {
      const map = canvasElement.querySelector<HTMLElement>(".leaflet-container")!.getBoundingClientRect();
      const m = marker().getBoundingClientRect();
      expect(Math.abs(m.left + m.width / 2 - (map.left + map.width / 2))).toBeLessThan(5);
    }, { timeout: 3000 });
  },
};

/** `clickToPlace={false}`: clicking the map does not move the marker. */
export const ReadOnly: Story = {
  args: { clickToPlace: false },
  play: async ({ canvasElement, args }) => {
    const container = await waitFor(() => {
      const el = canvasElement.querySelector<HTMLElement>(".leaflet-container");
      if (!el) throw new Error("map not mounted");
      return el;
    });
    await userEvent.click(container);
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};
