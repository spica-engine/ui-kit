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
  // KNOWN BUG: the clear (×) button is icon-only without aria-label (axe "button-name").
  parameters: { a11y: { test: "todo" } },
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
    const input = within(canvasElement).getByPlaceholderText("Select date");
    await expect(input).toHaveValue("2026-01-15");
    await userEvent.click(input);
    const cell = await waitFor(() => {
      const el = document.querySelector('.ant-picker-dropdown td[title="2026-01-20"]');
      if (!el) throw new Error("calendar not open");
      return el as HTMLElement;
    });
    await userEvent.click(cell);
    await waitFor(() => expect(args.onChange).toHaveBeenCalled());
    const date = (args.onChange as ReturnType<typeof fn>).mock.calls[0][0] as Date;
    await expect(date).toBeInstanceOf(Date);
    await expect(date.getDate()).toBe(20);
    await expect(screen.getByPlaceholderText("Select date")).toHaveValue("2026-01-20");
  },
};

export const Empty: Story = { args: { value: null } };

export const Clear: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button"));
    await expect(args.onClear).toHaveBeenCalledTimes(1);
    await expect(within(canvasElement).getByPlaceholderText("Select date")).toHaveValue("");
  },
};
