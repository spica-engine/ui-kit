import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import Input from "./Input";

const meta = {
  title: "Atoms/Input",
  component: Input,
  args: {
    placeholder: "Type something",
    name: "demo",
    "aria-label": "Demo input",
    onChange: fn(),
  },
  argTypes: {
    debounceDelay: {
      control: { type: "number", min: 0, step: 50 },
      description: "Delay (ms) before onChange is called. Local value updates immediately.",
    },
    disabled: { control: "boolean" },
    placeholder: { control: "text" },
    type: { control: "select", options: ["text", "number", "password", "email", "search"] },
    dimensionX: { control: "text" },
    dimensionY: { control: "text" },
  },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByRole("textbox", { name: "Demo input" });
    await userEvent.type(input, "hello");
    await expect(input).toHaveValue("hello");
    await waitFor(() => expect(args.onChange).toHaveBeenCalled());
    const lastEvent = (args.onChange as ReturnType<typeof fn>).mock.lastCall?.[0];
    await expect(lastEvent.target.value).toBe("hello");
    // onChange receives the real React change event (Formik's handleChange needs target.name).
    await expect(lastEvent.target).toBe(input);
    await expect(lastEvent.target.name).toBe("demo");
    await expect(typeof lastEvent.preventDefault).toBe("function");
    // Without debounceDelay onChange is synchronous: one call per keystroke.
    await expect(args.onChange).toHaveBeenCalledTimes(5);
  },
};

export const WithValue: Story = {
  args: { value: "Initial value" },
};

export const Debounced: Story = {
  args: { debounceDelay: 300 },
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByRole("textbox");
    await userEvent.type(input, "abc");
    // The visible value updates immediately; onChange is debounced into a single call.
    await expect(input).toHaveValue("abc");
    await expect(args.onChange).not.toHaveBeenCalled();
    await waitFor(() => expect(args.onChange).toHaveBeenCalledTimes(1), { timeout: 1500 });
  },
};

export const Disabled: Story = {
  args: { disabled: true, value: "Can't touch this" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("textbox")).toBeDisabled();
  },
};

export const Password: Story = {
  args: { type: "password", "aria-label": "Password", placeholder: "Password" },
};

const ControlledRender: Story["render"] = (args) => {
  const [value, setValue] = useState("");
  return (
    <div>
      <Input {...args} value={value} onChange={(e) => setValue(e.target.value)} />
      <p data-testid="echo">Value: {value}</p>
    </div>
  );
};

/** Controlled usage: the parent owns the value (typed at a human pace). */
export const Controlled: Story = {
  render: ControlledRender,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("textbox"), "spica", { delay: 50 });
    await waitFor(() => expect(canvas.getByTestId("echo")).toHaveTextContent("Value: spica"));
    await expect(canvas.getByRole("textbox")).toHaveValue("spica");
  },
};

/** Controlled + debounced: fast typing is kept locally and flushed once to the parent. */
export const ControlledDebouncedFastTyping: Story = {
  args: { debounceDelay: 100 },
  render: ControlledRender,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("textbox"), "spica engine");
    await waitFor(() =>
      expect(canvas.getByTestId("echo")).toHaveTextContent("Value: spica engine")
    );
    await expect(canvas.getByRole("textbox")).toHaveValue("spica engine");
  },
};

/** Controlled usage with fast typing: no keystrokes are lost. */
export const ControlledFastTyping: Story = {
  render: ControlledRender,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("textbox"), "spica");
    await waitFor(() => expect(canvas.getByTestId("echo")).toHaveTextContent("Value: spica"));
  },
};
