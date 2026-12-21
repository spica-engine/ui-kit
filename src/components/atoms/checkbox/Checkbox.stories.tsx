import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import Checkbox from "./Checkbox";

const meta = {
  title: "Atoms/Checkbox",
  component: Checkbox,
  args: { label: "Accept terms", checked: false, onChange: fn() },
  argTypes: {
    checked: { control: "boolean" },
    disabled: { control: "boolean" },
    indeterminate: { control: "boolean" },
    label: { control: "text" },
    onChange: {
      description:
        "Fired when the checkbox is toggled (click anywhere on the row, the label, or Space when focused). Receives the native change event: `e.target.checked` is the new state.",
    },
  },
  // Controlled: the component is fully controlled, so toggle state here.
  render: function Render(args) {
    const [checked, setChecked] = useState(args.checked);
    return (
      <Checkbox
        {...args}
        checked={checked}
        onChange={(e) => {
          setChecked(e.target.checked);
          args.onChange?.(e);
        }}
      />
    );
  },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    // The visible label is associated with the (visually hidden) native input.
    const box = canvas.getByRole("checkbox", { name: "Accept terms" });
    await expect(box).not.toBeChecked();
    await userEvent.click(canvas.getByText("Accept terms"));
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    const event = (args.onChange as ReturnType<typeof fn>).mock.lastCall?.[0];
    await expect(event.target).toBe(box);
    await expect(event.target.checked).toBe(true);
    await expect(box).toBeChecked();
    await userEvent.click(canvas.getByText("Accept terms"));
    await expect(box).not.toBeChecked();
  },
};

/** Keyboard: Tab focuses the native checkbox, Space toggles it. */
export const Keyboard: Story = {
  play: async ({ canvasElement, args }) => {
    const box = within(canvasElement).getByRole("checkbox", { name: "Accept terms" });
    await userEvent.tab();
    await expect(box).toHaveFocus();
    await userEvent.keyboard(" ");
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    await expect(box).toBeChecked();
  },
};

/** Clicking anywhere on the row (not only the label) toggles too. */
export const RowClick: Story = {
  args: { dimensionX: 300 },
  play: async ({ canvasElement, args }) => {
    const box = within(canvasElement).getByRole("checkbox");
    const row = box.closest("[class*='container']") as HTMLElement;
    await userEvent.click(row);
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    await expect(box).toBeChecked();
  },
};

export const Checked: Story = { args: { checked: true } };

export const Indeterminate: Story = {
  args: { indeterminate: true },
  play: async ({ canvasElement }) => {
    const box = within(canvasElement).getByRole("checkbox") as HTMLInputElement;
    await expect(box.indeterminate).toBe(true);
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("checkbox")).toBeDisabled();
    await userEvent.click(canvas.getByText("Accept terms"), { pointerEventsCheck: 0 });
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const DisabledChecked: Story = {
  args: { disabled: true, checked: true },
};

/** Without a visible label pass `aria-label`: it is forwarded to the native input. */
export const WithoutLabel: Story = {
  args: { label: undefined, "aria-label": "Select row" } as never,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("checkbox", { name: "Select row" })).toBeInTheDocument();
  },
};
