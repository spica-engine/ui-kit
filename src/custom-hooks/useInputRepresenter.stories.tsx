import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import useInputRepresenter, { TypeInputTypeMap, TypeProperties } from "./useInputRepresenter";

type TypeHarness = {
  properties: TypeProperties;
  initialValue: Record<string, unknown>;
  onChange: (value: Record<string, unknown>) => void;
  typeOverrides?: Partial<TypeInputTypeMap>;
};

/** Renders the inputs produced by `useInputRepresenter` for a property map. */
const Harness = ({ properties, initialValue, onChange, typeOverrides }: TypeHarness) => {
  const [value, setValue] = useState(initialValue);
  const inputs = useInputRepresenter({
    properties,
    value: value as never,
    typeOverrides,
    onChange: (v: Record<string, unknown>) => {
      setValue(v);
      onChange(v);
    },
  });
  return <div style={{ width: 420, display: "grid", gap: 12 }}>{inputs}</div>;
};

const meta = {
  title: "Hooks/useInputRepresenter",
  component: Harness,
  args: { properties: {}, initialValue: {}, onChange: fn() },
} satisfies Meta<typeof Harness>;

export default meta;
type Story = StoryObj<typeof meta>;

/** GeoJSON Point values are edited as lat/lng and emitted back as [lng, lat]. */
export const LocationGeoJson: Story = {
  args: {
    properties: { place: { type: "location", title: "Place" } } as unknown as TypeProperties,
    initialValue: { place: { type: "Point", coordinates: [29, 41] } },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const lat = canvas.getByRole("textbox", { name: "Place latitude" });
    const lng = canvas.getByRole("textbox", { name: "Place longitude" });
    await expect(lat).toHaveValue("41");
    await expect(lng).toHaveValue("29");
    await userEvent.clear(lat);
    await userEvent.type(lat, "40");
    await waitFor(() =>
      expect(args.onChange).toHaveBeenLastCalledWith({
        place: { type: "Point", coordinates: [29, 40] },
      })
    );
  },
};

/**
 * `key` is non-enumerable on the renderer props: an override can spread `{...props}` into
 * JSX without React's "key is spread" warning, while `props.key` / `props.fieldKey` still work.
 */
export const KeyNotSpread: Story = {
  args: {
    properties: { title: { type: "string", title: "Title" } } as unknown as TypeProperties,
    initialValue: { title: "" },
    typeOverrides: {
      string: (props) => {
        const spread = { ...props };
        return (
          <span data-testid="override">
            {String("key" in spread)}|{props.key}|{props.fieldKey}
          </span>
        );
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByTestId("override")).toHaveTextContent(
      "false|title|title"
    );
  },
};

/** The built-in array renderer reports changes under the property key (not its title). */
export const ArrayChangeKey: Story = {
  args: {
    properties: {
      tags: { type: "array", title: "Tags label", items: { type: "string", title: "Tag" } },
    } as unknown as TypeProperties,
    initialValue: { tags: ["a"] },
  },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: /add item/i }));
    await waitFor(() => expect(args.onChange).toHaveBeenCalled());
    const last = (args.onChange as ReturnType<typeof fn>).mock.lastCall?.[0];
    await expect(Object.keys(last)).toEqual(["tags"]);
  },
};
