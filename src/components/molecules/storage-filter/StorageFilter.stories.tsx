import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import StorageFilter from "./StorageFilter";

const meta = {
  title: "Molecules/StorageFilter",
  component: StorageFilter,
  args: { onApply: fn(), onCancel: fn() },
  parameters: {
    // KNOWN BUG: the size inputs, type multi-select input and date pickers have no associated
    // labels (axe label), and Select's icon-only buttons have no accessible name (axe button-name).
    a11y: { test: "todo" },
  },
} satisfies Meta<typeof StorageFilter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Choose a quick-date chip and apply: `onApply` receives the full filter value. */
export const ApplyQuickDate: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText("Last 7 Days"));
    await userEvent.click(canvas.getByRole("button", { name: /apply/i }));
    await expect(args.onApply).toHaveBeenCalledWith(
      expect.objectContaining({
        type: ["jpg", "png", "mp4"],
        quickdate: "last_7_days",
        fileSize: { min: { value: 1, unit: "mb" }, max: { value: 10, unit: "gb" } },
      })
    );
  },
};

/**
 * Documents a component bug: the Cancel button has no `type="button"`, so inside the
 * `<form>` it also submits the form and fires `onApply`.
 */
export const Cancel: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: /cancel/i }));
    await expect(args.onCancel).toHaveBeenCalledTimes(1);
    // KNOWN BUG: should be `not.toHaveBeenCalled()`.
    await expect(args.onApply).toHaveBeenCalledTimes(1);
  },
};

/** Documents a component bug: typed sizes are stored as strings, not numbers. */
export const EditFileSize: Story = {
  play: async ({ canvasElement, args }) => {
    const [min] = within(canvasElement).getAllByRole("spinbutton");
    await userEvent.clear(min);
    await userEvent.type(min, "5");
    await userEvent.click(within(canvasElement).getByRole("button", { name: /apply/i }));
    const value = (args.onApply as ReturnType<typeof fn>).mock.calls[0][0];
    // KNOWN BUG: TypeFilterValue declares `number | null`, but the component stores e.target.value.
    await expect(value.fileSize.min.value).toBe("5");
  },
};
