import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within, waitFor } from "storybook/test";
import DatePicker from "./DatePicker";

/**
 * Wrapper around antd `DatePicker`. `value` accepts a Date, an ISO/parsable string or null;
 * `onChange` receives the **formatted date string** (antd `dateString`), not a Date.
 * A non-date string value (e.g. a placeholder token like `"{{now}}"`) is rendered as a tag
 * (or via `renderLabel`) and opens the picker when clicked.
 */
const meta = {
  title: "Atoms/DatePicker",
  component: DatePicker,
  args: { value: null, onChange: fn(), placeholder: "Select date", "aria-label": "Date" },
  argTypes: {
    value: { control: "text" },
    showTime: { control: "boolean" },
    disabled: { control: "boolean" },
    status: { control: "inline-radio", options: [undefined, "error", "warning"] },
    size: { control: "inline-radio", options: ["small", "middle", "large"] },
    format: { control: "text" },
    placeholder: { control: "text" },
    renderLabel: { control: false },
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return (
      <DatePicker
        {...args}
        value={value}
        onChange={(v) => {
          setValue(v as string);
          args.onChange?.(v);
        }}
      />
    );
  },
  decorators: [(Story) => <div style={{ minHeight: 380 }}><Story /></div>],
} satisfies Meta<typeof DatePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { format: "YYYY-MM-DD" },
  parameters: {
    // KNOWN BUG (color-contrast): the antd calendar popup is not themed by DatePicker.tsx;
    // out-of-month day cells render #bfbfbf on #fff (1.83:1). The popup may still be open
    // when axe runs after this play function.
    a11y: { test: "todo" },
  },
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByPlaceholderText("Select date");
    await expect(input).toHaveValue("");
    await userEvent.click(input);
    await waitFor(() => expect(document.querySelector(".ant-picker-dropdown")).not.toBeNull());
    // Type a date (independent of "today") and confirm with Enter.
    await userEvent.type(input, "2026-01-15{enter}", { skipClick: true });
    await waitFor(() => expect(args.onChange).toHaveBeenCalledWith("2026-01-15"));
    await expect(input).toHaveValue("2026-01-15");
  },
};

export const WithValue: Story = { args: { value: "2026-03-14T10:00:00.000Z" } };

export const WithTime: Story = { args: { value: "2026-03-14T10:00:00.000Z", showTime: true } };

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: 8 }}>
      <DatePicker {...args} size="small" aria-label="Small" />
      <DatePicker {...args} size="middle" aria-label="Middle" />
      <DatePicker {...args} size="large" aria-label="Large" />
    </div>
  ),
};

export const Error: Story = { args: { status: "error" } };

export const Disabled: Story = {
  args: { disabled: true, value: "2026-03-14" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("textbox")).toBeDisabled();
  },
};

/** Non-date strings render as a tag; clicking it opens the picker. */
export const StringValue: Story = {
  args: { value: "{{now}}" },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByText("{{now}}"));
    await waitFor(() => expect(document.querySelector(".ant-picker-dropdown")).not.toBeNull());
  },
};

/**
 * KNOWN BUG: `value={undefined}` is parsed with `dayjs(undefined)`, which is *now*, so an
 * empty/uncontrolled picker shows today's date instead of being empty (DatePicker.tsx:30).
 */
export const UndefinedValue: Story = {
  args: { value: undefined },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByPlaceholderText("Select date");
    // Documents current (buggy) behaviour: input is pre-filled with today.
    await expect((input as HTMLInputElement).value).not.toBe("");
  },
};
