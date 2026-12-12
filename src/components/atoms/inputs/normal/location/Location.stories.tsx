import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import LocationInput from "./Location";

const meta = {
  title: "Atoms/Inputs/Normal/LocationInput",
  component: LocationInput,
  args: {
    title: "Office",
    coordinates: { lat: 41.0082, lng: 28.9784 },
    onChange: fn(),
  },
  argTypes: {
    title: { control: "text" },
    coordinates: { control: "object", description: "{ lat, lng } — initial value of the text fields" },
  },
  parameters: {
    // Map tiles come from tile.openstreetmap.org and may not load offline.
    a11y: {
      // KNOWN BUG (atoms/map/Map.tsx): the Leaflet <Marker> is rendered without `alt`/`title`, so
      // the marker <img role="button"> has no accessible name (axe aria-command-name). The two
      // coordinate inputs rely on placeholder only. Header text fails color-contrast.
      test: "todo",
    },
  },
  decorators: [(Story) => <div style={{ width: 420 }}><Story /></div>],
} satisfies Meta<typeof LocationInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const lat = canvas.getByPlaceholderText("Latitude");
    await expect(lat).toHaveValue("41.0082");
    await userEvent.clear(lat);
    await userEvent.type(lat, "40.5");
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith({ lat: 40.5, lng: 28.9784 }));
    const lng = canvas.getByPlaceholderText("Longitude");
    await userEvent.clear(lng);
    await userEvent.type(lng, "29");
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith({ lat: 40.5, lng: 29 }));
  },
};

export const Empty: Story = {
  args: { coordinates: undefined },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByPlaceholderText("Latitude")).toHaveValue("");
  },
};
