import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import DateMinimizedInput from "./Date";

const meta = {
  title: "Atoms/Inputs/Minimized/DateMinimizedInput",
  component: DateMinimizedInput,
  args: {
    value: "2026-01-15",
    placeholder: "Select date",
    onChange: fn(),
    onClear: fn(),
  },
  argTypes: {
    value: { control: "text", description: "Date | ISO string | null" },
    placeholder: { control: "text" },
    datePickerClassName: { control: "text" },
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    useEffect(() => setValue(args.value), [args.value]);
    return (
      <div style={{ width: 260 }}>
        <DateMinimizedInput
          {...args}
          value={value}
          onChange={(v) => {
            setValue(v);
            args.onChange?.(v);
          }}
          onClear={() => {
            setValue(null);
            args.onClear?.();
          }}
        />
      </div>
    );
  },
} satisfies Meta<typeof DateMinimizedInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await expect(within(canvasElement).getByText("2026-01-15")).toBeInTheDocument();
    await userEvent.click(within(canvasElement).getByText("2026-01-15"));
    const dialog = await waitFor(() => screen.getByRole("dialog"));
    await userEvent.click(within(dialog).getByRole("button", { name: "Tuesday, January 20, 2026" }));
    await waitFor(() => expect(args.onChange).toHaveBeenCalled());
    const date = (args.onChange as ReturnType<typeof fn>).mock.calls[0][0] as Date;
    await expect(date).toBeInstanceOf(Date);
    await expect(date.getDate()).toBe(20);
    await expect(within(canvasElement).getByText("2026-01-20")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};

export const Empty: Story = { args: { value: null } };

export const Clear: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Clear date" }));
    await expect(args.onClear).toHaveBeenCalledTimes(1);
    await expect(within(canvasElement).getByText("Select date")).toBeInTheDocument();
  },
};
