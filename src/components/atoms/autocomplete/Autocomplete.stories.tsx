import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within, screen, waitFor } from "storybook/test";
import Autocomplete from "./Autocomplete";

const fruits = ["Apple", "Apricot", "Banana", "Blueberry", "Cherry", "Grape", "Mango"];

const meta = {
  title: "Atoms/Autocomplete",
  component: Autocomplete,
  args: {
    options: fruits,
    placement: "bottom",
    inputProps: { placeholder: "Search fruit", "aria-label": "Fruit" },
  },
  argTypes: {
    options: { control: "object", description: "Suggestion list (filtered case-insensitively by the typed text)" },
    placement: { control: "inline-radio", options: ["bottom", "top"] },
    inputProps: { control: "object", description: "Props forwarded to the inner Input" },
    popupClassName: { control: "text" },
  },
  decorators: [(Story) => <div style={{ width: 280, minHeight: 320 }}><Story /></div>],
} satisfies Meta<typeof Autocomplete>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole("textbox", { name: "Fruit" });
    await userEvent.click(input);
    // Menu opens with every option
    await waitFor(() => expect(screen.getByText("Blueberry")).toBeInTheDocument());
    // skipClick: clicking the input again toggles the menu closed.
    // KNOWN BUG (Input.tsx local value + debounced onChange): keystrokes typed before the parent
    // echoes back the previous value are lost, so type with a small per-key delay.
    await userEvent.type(input, "ap", { skipClick: true, delay: 50 });
    await expect(input).toHaveValue("ap");
    await waitFor(() => expect(screen.queryByText("Banana")).not.toBeInTheDocument());
    await expect(screen.getByText("Apple")).toBeInTheDocument();
    await expect(screen.getByText("Grape")).toBeInTheDocument();
    await userEvent.click(screen.getByText("Apricot"));
    await expect(input).toHaveValue("Apricot");
    await waitFor(() => expect(screen.queryByText("Apple")).not.toBeInTheDocument());
  },
};

/**
 * Controlled usage. `inputProps.onChange` is called with the raw event while typing,
 * but with the selected **string** when an option is picked (see KNOWN BUG in the
 * `Controlled` play function).
 */
export const Controlled: Story = {
  args: { inputProps: { "aria-label": "Fruit", onChange: fn() } },
  render: function Render(args) {
    const [value, setValue] = useState("");
    return (
      <Autocomplete
        {...args}
        inputProps={{
          ...args.inputProps,
          value,
          onChange: (e) => {
            const v = typeof e === "string" ? e : e.target.value;
            setValue(v);
            args.inputProps?.onChange?.(e);
          },
        }}
      />
    );
  },
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByRole("textbox", { name: "Fruit" });
    await userEvent.click(input);
    await userEvent.click(await screen.findByText("Cherry"));
    // KNOWN BUG: onChange is typed as ChangeEventHandler but receives a plain string on selection.
    await expect(args.inputProps?.onChange).toHaveBeenCalledWith("Cherry");
    await expect(input).toHaveValue("Cherry");
  },
};

export const PlacementTop: Story = {
  args: { placement: "top" },
  decorators: [(Story) => <div style={{ paddingTop: 300 }}><Story /></div>],
};

export const Disabled: Story = {
  args: { inputProps: { "aria-label": "Fruit", disabled: true, placeholder: "Disabled" } },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole("textbox", { name: "Fruit" });
    await expect(input).toBeDisabled();
    await userEvent.click(input, { pointerEventsCheck: 0 });
    await expect(screen.queryByText("Apple")).not.toBeInTheDocument();
  },
};
