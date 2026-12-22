import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fireEvent, fn, userEvent, waitFor, within } from "storybook/test";
import NumberStepper, { TypeNumberStepper } from "./NumberStepper";
import { countDecimals, defaultParse, roundTo } from "./stepperMath";

const onChange = fn();

const Controlled = (args: TypeNumberStepper) => {
  const [value, setValue] = useState<number | null>(args.value);
  return (
    <NumberStepper
      {...args}
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
};

const meta = {
  title: "Molecules/NumberStepper",
  component: NumberStepper,
  args: { label: "Quantity", value: 2, onChange: fn(), min: 0, max: 10 },
  render: (args) => <Controlled {...args} />,
  decorators: [
    (Story) => (
      <div style={{ width: 280, maxWidth: "100%" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof NumberStepper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    onChange.mockClear();
    const canvas = within(canvasElement);
    const input = canvas.getByRole("spinbutton", { name: "Quantity" });
    await expect(input).toHaveAttribute("aria-valuenow", "2");
    await expect(input).toHaveAttribute("aria-valuemin", "0");
    await expect(input).toHaveAttribute("aria-valuemax", "10");
    await expect(input).toHaveAttribute("inputmode", "decimal");

    await userEvent.click(input);
    await userEvent.keyboard("{ArrowUp}");
    await expect(input).toHaveAttribute("aria-valuenow", "3");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await expect(input).toHaveAttribute("aria-valuenow", "1");

    // PageUp is ten steps, clamped to max; the + button turns off at the bound.
    await userEvent.keyboard("{PageUp}");
    await expect(input).toHaveAttribute("aria-valuenow", "10");
    await expect(canvas.getByRole("button", { name: "Increase Quantity" })).toBeDisabled();

    await userEvent.keyboard("{Home}");
    await expect(input).toHaveAttribute("aria-valuenow", "0");
    await expect(canvas.getByRole("button", { name: "Decrease Quantity" })).toBeDisabled();
    await userEvent.keyboard("{End}");
    await expect(input).toHaveAttribute("aria-valuenow", "10");

    // Buttons step too.
    await userEvent.click(canvas.getByRole("button", { name: "Decrease Quantity" }));
    await expect(input).toHaveAttribute("aria-valuenow", "9");
    await expect(onChange).toHaveBeenLastCalledWith(9);
  },
};

/** Typed text is committed on Enter / blur; text that is not a number reverts; out of range clamps. */
export const Typing: Story = {
  play: async ({ canvasElement }) => {
    onChange.mockClear();
    const canvas = within(canvasElement);
    const input = canvas.getByRole("spinbutton", { name: "Quantity" });
    await userEvent.clear(input);
    await userEvent.type(input, "7");
    // Nothing is committed while typing.
    await expect(onChange).not.toHaveBeenCalled();
    await userEvent.keyboard("{Enter}");
    await expect(onChange).toHaveBeenLastCalledWith(7);

    await userEvent.clear(input);
    await userEvent.type(input, "abc");
    await userEvent.tab();
    await expect(input).toHaveValue("7");

    await userEvent.clear(input);
    await userEvent.type(input, "42");
    await userEvent.tab();
    await expect(input).toHaveValue("10");

    // Emptying the field commits null.
    await userEvent.clear(input);
    await userEvent.tab();
    await expect(onChange).toHaveBeenLastCalledWith(null);
    await expect(input).not.toHaveAttribute("aria-valuenow");
  },
};

/** Holding a button repeats. */
export const PressAndHold: Story = {
  args: { value: 0, max: 100 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("spinbutton", { name: "Quantity" });
    const plus = canvas.getByRole("button", { name: "Increase Quantity" });
    await fireEvent.pointerDown(plus, { button: 0 });
    await waitFor(
      () => expect(Number(input.getAttribute("aria-valuenow"))).toBeGreaterThanOrEqual(4),
      {
        timeout: 2000,
      }
    );
    await fireEvent.pointerUp(window);
    const stopped = Number(input.getAttribute("aria-valuenow"));
    await new Promise((r) => setTimeout(r, 200));
    await expect(input).toHaveAttribute("aria-valuenow", String(stopped));
  },
};

/** Currency formatting: the formatted text is the aria-valuetext; typing "$" and "," is fine. */
export const Currency: Story = {
  args: {
    label: "Price",
    value: 1234.5,
    min: 0,
    max: 100000,
    step: 0.5,
    precision: 2,
    formatValue: (v: number) =>
      new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(v),
  },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole("spinbutton", { name: "Price" });
    await expect(input).toHaveValue("$1,234.50");
    await expect(input).toHaveAttribute("aria-valuetext", "$1,234.50");
    await userEvent.clear(input);
    await userEvent.type(input, "$2,000.125");
    await userEvent.tab();
    await expect(input).toHaveValue("$2,000.13");
    await expect(input).toHaveAttribute("aria-valuenow", "2000.13");
  },
};

/** A unit suffix and a decimal step. */
export const Units: Story = {
  args: {
    label: "Weight",
    value: 1.5,
    min: 0,
    max: 5,
    step: 0.1,
    formatValue: (v: number) => `${v.toFixed(1)} kg`,
  },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole("spinbutton", { name: "Weight" });
    await userEvent.click(input);
    await userEvent.keyboard("{ArrowUp}{ArrowUp}{ArrowUp}");
    // No float drift: 1.5 + 0.1 × 3 = 1.8.
    await expect(input).toHaveAttribute("aria-valuenow", "1.8");
    await expect(input).toHaveValue("1.8 kg");
  },
};

export const Empty: Story = { args: { value: null, placeholder: "0" } };

export const Small: Story = { args: { size: "sm", label: "Rows" } };

export const HiddenLabel: Story = {
  args: { hideLabel: true, label: "Guests" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("spinbutton", { name: "Guests" })).toBeVisible();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("spinbutton", { name: "Quantity" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Increase Quantity" })).toBeDisabled();
  },
};

export const WithError: Story = {
  args: { value: 12, max: 20, error: "Only 10 left in stock", description: "Pick 1–10" },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole("spinbutton", { name: "Quantity" });
    await expect(input).toBeInvalid();
    await expect(input).toHaveAccessibleDescription("Pick 1–10 Only 10 left in stock");
  },
};

export const DarkTheme: Story = { globals: { theme: "dark" } };

export const Compact: Story = { globals: { density: "compact" } };

export const RTL: Story = {
  globals: { direction: "rtl" },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole("spinbutton", { name: "Quantity" });
    await userEvent.click(input);
    await userEvent.keyboard("{ArrowUp}");
    await expect(input).toHaveAttribute("aria-valuenow", "3");
  },
};

/** Unit checks of the helpers. */
export const HelperCases: Story = {
  play: async () => {
    await expect(countDecimals(1)).toBe(0);
    await expect(countDecimals(0.25)).toBe(2);
    await expect(countDecimals(1e-7)).toBe(7);
    await expect(roundTo(1.005, 2)).toBe(1.01);
    await expect(roundTo(0.1 + 0.2, 2)).toBe(0.3);
    await expect(roundTo(-0.001, 2)).toBe(0);
    await expect(defaultParse("$1,234.50")).toBe(1234.5);
    await expect(defaultParse("12 kg")).toBe(12);
    await expect(defaultParse("−3")).toBe(-3);
    await expect(defaultParse(".5")).toBe(0.5);
    await expect(defaultParse("abc")).toBeNull();
    await expect(defaultParse("1-2")).toBeNull();
  },
};
