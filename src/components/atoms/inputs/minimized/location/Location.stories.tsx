import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, fn, waitFor, within } from "storybook/test";
import LocationMinimizedInput from "./Location";

/**
 * Shows "lat , lng" in an input; clicking opens a Leaflet map in a popover.
 * Typing a valid "lat, lng" pair calls `mapProps.onChange`.
 */
const meta = {
  title: "Atoms/Inputs/Minimized/LocationMinimizedInput",
  component: LocationMinimizedInput,
  args: {
    mapProps: { coordinates: { lat: 41.0082, lng: 28.9784 }, onChange: fn() },
  },
  argTypes: {
    mapProps: { control: "object" },
    contentProps: { control: "object" },
  },
  decorators: [(Story) => <div style={{ width: 280 }}><Story /></div>],
} satisfies Meta<typeof LocationMinimizedInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await expect(
      within(canvasElement).getByRole("textbox", { name: "Coordinates (lat, lng)" })
    ).toHaveValue("41.0082 , 28.9784");
    // No spurious onChange on mount.
    await expect(args.mapProps!.onChange).not.toHaveBeenCalled();
  },
};

export const Empty: Story = {
  args: { mapProps: { onChange: fn() } },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole("textbox");
    // "lat , lng" is a placeholder, not a value.
    await expect(input).toHaveValue("");
    await expect(input).toHaveAttribute("placeholder", "lat , lng");
  },
};

export const TypeCoordinates: Story = {
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByRole("textbox");
    fireEvent.change(input, { target: { value: "10.5, 20.25" } });
    await waitFor(() =>
      expect(args.mapProps!.onChange).toHaveBeenLastCalledWith({ lat: 10.5, lng: 20.25 })
    );
    // Non-coordinate text is rejected: onChange is not called again and the text is not shown.
    const calls = (args.mapProps!.onChange as ReturnType<typeof fn>).mock.calls.length;
    fireEvent.change(input, { target: { value: "abc" } });
    await expect(args.mapProps!.onChange).toHaveBeenCalledTimes(calls);
    await expect(input).toHaveValue("10.5, 20.25");
  },
};

export const CustomIcon: Story = {
  args: { icon: <span aria-hidden>📍</span> },
};
