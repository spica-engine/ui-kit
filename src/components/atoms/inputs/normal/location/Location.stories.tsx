import { useState } from "react";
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
  },
  decorators: [(Story) => <div style={{ width: 420 }}><Story /></div>],
} satisfies Meta<typeof LocationInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const lat = canvas.getByRole("textbox", { name: "Office latitude" });
    await expect(lat).toHaveValue("41.0082");
    await expect(canvas.getByRole("group", { name: "Office" })).toBeInTheDocument();
    await userEvent.clear(lat);
    await userEvent.type(lat, "40.5");
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith({ lat: 40.5, lng: 28.9784 }));
    const lng = canvas.getByPlaceholderText("Longitude");
    await userEvent.clear(lng);
    await userEvent.type(lng, "29");
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith({ lat: 40.5, lng: 29 }));
  },
};

/** The text fields follow the `coordinates` prop after mount. */
export const ControlledCoordinates: Story = {
  render: function Render(args) {
    const [coords, setCoords] = useState(args.coordinates);
    return (
      <>
        <button type="button" onClick={() => setCoords({ lat: 1.5, lng: 2.5 })}>
          Move
        </button>
        <LocationInput {...args} coordinates={coords} />
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Move" }));
    await waitFor(() => expect(canvas.getByPlaceholderText("Latitude")).toHaveValue("1.5"));
    await expect(canvas.getByPlaceholderText("Longitude")).toHaveValue("2.5");
  },
};

export const Empty: Story = {
  args: { coordinates: undefined },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByPlaceholderText("Latitude")).toHaveValue("");
  },
};
