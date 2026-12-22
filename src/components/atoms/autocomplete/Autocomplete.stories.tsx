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
    const input = within(canvasElement).getByRole("combobox", { name: "Fruit" });
    await userEvent.click(input);
    // Menu opens with every option
    await waitFor(() => expect(screen.getByText("Blueberry")).toBeInTheDocument());
    // Clicking the input again keeps it open (no toggle-close); fast typing keeps every key.
    await userEvent.type(input, "ap");
    await expect(screen.getByRole("listbox")).toBeInTheDocument();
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
 * Controlled usage. `inputProps.onChange` gets the change event while typing and an
 * event-like `{ target: { value } }` when an option is picked; filtering keeps working.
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
            setValue(e.target.value);
            args.inputProps?.onChange?.(e);
          },
        }}
      />
    );
  },
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByRole("combobox", { name: "Fruit" });
    // A consumer onChange no longer replaces the internal filtering.
    await userEvent.type(input, "ch");
    await waitFor(() => expect(screen.queryByText("Apple")).not.toBeInTheDocument());
    await userEvent.click(await screen.findByRole("option", { name: "Cherry" }));
    const last = (args.inputProps?.onChange as ReturnType<typeof fn>).mock.lastCall?.[0];
    await expect(last.target.value).toBe("Cherry");
    await expect(input).toHaveValue("Cherry");
  },
};

/** Keyboard: ArrowDown highlights options, Enter picks the highlighted one. */
export const Keyboard: Story = {
  args: { onSelect: fn() },
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByRole("combobox", { name: "Fruit" });
    await userEvent.type(input, "b");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    await expect(args.onSelect).toHaveBeenCalledWith("Blueberry");
    await expect(input).toHaveValue("Blueberry");
  },
};

export const PlacementTop: Story = {
  args: { placement: "top" },
  decorators: [(Story) => <div style={{ paddingTop: 300 }}><Story /></div>],
};

export const Disabled: Story = {
  args: { inputProps: { "aria-label": "Fruit", disabled: true, placeholder: "Disabled" } },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole("combobox", { name: "Fruit" });
    await expect(input).toBeDisabled();
    await userEvent.click(input, { pointerEventsCheck: 0 });
    await expect(screen.queryByText("Apple")).not.toBeInTheDocument();
  },
};
