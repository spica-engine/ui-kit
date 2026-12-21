import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import Select, { TypeValue } from "./Select";

const fruits = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
  { value: "cherry", label: "Cherry", description: "seasonal" },
  { value: "grape", label: "Grape" },
];

const meta = {
  title: "Molecules/Select",
  component: Select,
  args: {
    options: fruits,
    placeholder: "Select a fruit",
    onChange: fn(),
  },
  argTypes: {
    value: { control: "object" },
    options: { control: "object" },
    groups: { control: "object" },
    placeholder: { control: "text" },
    placement: { control: "inline-radio", options: ["bottom", "top"] },
    multiple: { control: "boolean" },
    maxCount: { control: "number" },
    disabled: { control: "boolean" },
    clearable: { control: "boolean" },
    searchable: { control: "boolean" },
    showFooter: { control: "boolean" },
    allowFreeform: { control: "boolean", description: "Multiple mode only: type + Enter adds a tag." },
    prefixIcon: { control: "text" },
    disableClick: { control: "boolean" },
  },
  // Controlled wrapper so Controls + interactions behave like real usage.
  render: function Render(args) {
    const [value, setValue] = useState<TypeValue | undefined>(args.value);
    return (
      <div style={{ width: 260 }}>
        <Select
          {...args}
          value={value}
          onChange={(v) => {
            setValue(v);
            args.onChange?.(v);
          }}
        />
      </div>
    );
  },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const combobox = canvas.getByRole("combobox", { name: "Select a fruit" });
    await expect(combobox).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(canvas.getByText("Select a fruit"));
    await expect(combobox).toHaveAttribute("aria-expanded", "true");
    const listbox = await screen.findByRole("listbox");
    await expect(within(listbox).getAllByRole("option")).toHaveLength(4);
    // Popup is as wide as the trigger and attached right below it.
    const triggerRect = combobox.getBoundingClientRect();
    const popup = listbox.parentElement as HTMLElement;
    await waitFor(() => {
      const popupRect = popup.getBoundingClientRect();
      expect(Math.abs(popupRect.width - triggerRect.width)).toBeLessThanOrEqual(1);
      expect(Math.abs(popupRect.left - triggerRect.left)).toBeLessThanOrEqual(1);
      expect(popupRect.top).toBeGreaterThanOrEqual(triggerRect.bottom);
      expect(popupRect.top - triggerRect.bottom).toBeLessThanOrEqual(8);
    });
    await userEvent.click(await screen.findByText("Banana"));
    await expect(args.onChange).toHaveBeenCalledWith("banana");
    // Dropdown closes and trigger shows the label.
    await waitFor(() => expect(screen.queryByText("Apple")).toBeNull());
    await expect(canvas.getByText("Banana")).toBeInTheDocument();
  },
};

/** Keyboard: Enter opens, arrows move the highlight, Enter selects, Escape closes. */
export const Keyboard: Story = {
  play: async ({ canvasElement, args }) => {
    const combobox = within(canvasElement).getByRole("combobox");
    combobox.focus();
    await userEvent.keyboard("{Enter}");
    await screen.findByRole("listbox");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    const active = combobox.getAttribute("aria-activedescendant");
    await expect(active && document.getElementById(active)).toHaveTextContent("Cherry");
    await userEvent.keyboard("{Enter}");
    await expect(args.onChange).toHaveBeenCalledWith("cherry");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    await userEvent.keyboard("{ArrowDown}");
    await screen.findByRole("listbox");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    await expect(combobox).toHaveFocus();
  },
};

/** The dropdown follows its trigger when the page layout shifts while it is open. */
export const RepositionOnLayoutShift: Story = {
  render: function Render(args) {
    const [pad, setPad] = useState(0);
    return (
      <div style={{ width: 260 }}>
        <button type="button" onClick={() => setPad((p) => p + 60)}>
          Shift layout
        </button>
        <div style={{ height: pad }} />
        <Select {...args} />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const combobox = canvas.getByRole("combobox");
    await userEvent.click(combobox);
    const listbox = await screen.findByRole("listbox");
    const popup = listbox.parentElement as HTMLElement;
    // Shift the layout without closing (fire the click programmatically, no outside mousedown).
    canvas.getByRole("button", { name: "Shift layout" }).click();
    await waitFor(() => {
      const t = combobox.getBoundingClientRect();
      const p = popup.getBoundingClientRect();
      expect(Math.abs(p.top - t.bottom)).toBeLessThanOrEqual(8);
    });
  },
};

export const WithValue: Story = {
  args: { value: "cherry" },
};

export const PrimitiveOptions: Story = {
  args: { options: ["kb", "mb", "gb", "tb"], value: "mb" },
};

export const Clearable: Story = {
  args: { value: "apple", clearable: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Clear selection" }));
    await expect(args.onChange).toHaveBeenCalledWith("");
    await expect(canvas.getByText("Select a fruit")).toBeInTheDocument();
  },
};

export const Disabled: Story = {
  args: { disabled: true, value: "apple" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("combobox")).toHaveAttribute("aria-disabled", "true");
    // Disabled trigger has pointer-events: none; force the click to prove nothing opens.
    await userEvent.click(within(canvasElement).getByText("Apple"), { pointerEventsCheck: 0 });
    await expect(screen.queryByText("Banana")).toBeNull();
  },
};

export const Searchable: Story = {
  args: { searchable: true },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByText("Select a fruit"));
    // Exactly one (labelled) search input, focused on open.
    const inputs = await screen.findAllByPlaceholderText("Search…");
    await expect(inputs).toHaveLength(1);
    const search = screen.getByRole("combobox", { name: "Search options" });
    await waitFor(() => expect(search).toHaveFocus());
    await userEvent.type(search, "gra");
    await waitFor(() => expect(screen.queryByText("Apple")).toBeNull());
    await userEvent.click(screen.getByText("Grape"));
    await expect(args.onChange).toHaveBeenCalledWith("grape");
  },
};

export const SearchNoResults: Story = {
  args: { searchable: true },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByText("Select a fruit"));
    const search = await screen.findByRole("combobox", { name: "Search options" });
    await userEvent.type(search, "zzz");
    await expect(await screen.findByText("No results")).toBeInTheDocument();
  },
};

/** Grouped options without an `options` prop (used to crash with "Maximum update depth exceeded"). */
export const Grouped: Story = {
  args: {
    options: undefined,
    groups: [
      { label: "Fruits", items: fruits.slice(0, 2) },
      { label: "Vegetables", items: [{ value: "carrot", label: "Carrot" }, { value: "leek", label: "Leek" }] },
    ],
    placeholder: "Pick produce",
  },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByText("Pick produce"));
    await expect(await screen.findByRole("group", { name: "Vegetables" })).toBeInTheDocument();
    await userEvent.click(screen.getByText("Carrot"));
    await expect(args.onChange).toHaveBeenCalledWith("carrot");
  },
};

export const WithPrefixIcon: Story = {
  args: { prefixIcon: "filter" },
};

export const Multiple: Story = {
  args: { multiple: true, value: ["apple"], placeholder: "Select fruits" },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Remove Apple" })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("combobox", { name: "Select fruits" }));
    await userEvent.click(await screen.findByText("Cherry"));
    await expect(args.onChange).toHaveBeenLastCalledWith(["apple", "cherry"]);
    // Dropdown stays open in multiple mode; clicking again deselects.
    await userEvent.click(screen.getAllByText("Cherry").at(-1)!);
    await expect(args.onChange).toHaveBeenLastCalledWith(["apple"]);
  },
};

export const MultipleWithMaxCount: Story = {
  args: { multiple: true, value: ["apple", "banana"], maxCount: 2, showFooter: true },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("combobox"));
    await expect(await screen.findByText("2 selected")).toBeInTheDocument();
    await expect(screen.getByRole("option", { name: "Grape" })).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(screen.getByText("Grape"));
    // maxCount is enforced: a disabled option can't be added.
    await expect(args.onChange).not.toHaveBeenCalled();
    // "Select all" respects maxCount too.
    await userEvent.click(screen.getByRole("button", { name: "Select all" }));
    await expect(args.onChange).toHaveBeenLastCalledWith(["apple", "banana"]);
  },
};

export const MultipleFreeform: Story = {
  args: { multiple: true, value: [], allowFreeform: true, options: ["red", "green"], placeholder: "Add tags" },
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByRole("combobox");
    await userEvent.type(input, "purple{Enter}");
    await expect(args.onChange).toHaveBeenLastCalledWith(["purple"]);
    await expect(within(canvasElement).getByText("purple")).toBeInTheDocument();
    await userEvent.type(input, "{Backspace}");
    await expect(args.onChange).toHaveBeenLastCalledWith([]);
  },
};
