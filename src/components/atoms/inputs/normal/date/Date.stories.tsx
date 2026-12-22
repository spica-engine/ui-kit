import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import DateInput from "./Date";

const meta = {
  title: "Atoms/Inputs/Normal/DateInput",
  component: DateInput,
  args: {
    label: "Published at",
    onChange: fn(),
  },
  argTypes: {
    label: { control: "text" },
    value: { control: "date" },
    description: { control: "text" },
    placeholder: { control: "text" },
    datePickerProps: { control: "object", description: "Forwarded to DatePicker (showTime, format, disabled, …)" },
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    useEffect(() => setValue(args.value), [args.value]);
    return (
      <div style={{ width: 360 }}>
        <DateInput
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
} satisfies Meta<typeof DateInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: /^Published at/ }));
    const dialog = await waitFor(() => screen.getByRole("dialog"));
    await userEvent.click(within(dialog).getByRole("button", { current: "date" }));
    await waitFor(() => expect(args.onChange).toHaveBeenCalled());
    const date = (args.onChange as ReturnType<typeof fn>).mock.lastCall?.[0] as Date;
    await expect(date.toDateString()).toBe(new Date().toDateString());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};

export const Populated: Story = {
  args: { value: new Date(2024, 5, 1) },
};

export const WithDescription: Story = {
  args: { description: "Local time zone." },
};

export const WithTime: Story = {
  args: { datePickerProps: { showTime: true } },
};

/** A non-date string value is shown as is, with a clear button. */
export const StringValue: Story = {
  args: { value: "now" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("now")).toBeInTheDocument();
  },
};

/** Clearing emits `null` (not an Invalid Date). */
export const ClearEmitsNull: Story = {
  args: { value: "now" },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Clear date" }));
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
  },
};

/** An empty value shows the placeholder (not today's date). */
export const Empty: Story = {
  args: { value: undefined },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Enter Published at")).toBeInTheDocument();
  },
};
