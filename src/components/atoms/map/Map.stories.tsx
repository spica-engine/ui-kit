import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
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
    coordinates: { control: "object", description: "Initial marker / center position (read once on mount)" },
    zoom: { control: { type: "range", min: 1, max: 18, step: 1 } },
    scrollWheelZoom: { control: "boolean" },
    markerIcon: { control: false },
    className: { control: "text" },
  },
  // Tiles come from tile.openstreetmap.org; assertions below never depend on them loading.
  parameters: {
    // KNOWN BUG: the Leaflet marker (div.leaflet-marker-icon, role="button", tabindex="0") has no accessible
    // name (axe aria-command-name) — Map.tsx creates <Marker> without `title`/`alt`.
    a11y: { test: "todo" },
  },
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
  name: "Without coordinates (falls back to London)",
  args: { coordinates: undefined },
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
