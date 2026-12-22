import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import ErrorBoundary from "./ErrorBoundary";

/** Renders normally until its button is pressed, then throws during render. */
const Fragile = ({ message = "Could not read the response" }: { message?: string }) => {
  const [broken, setBroken] = useState(false);
  if (broken) throw new Error(message);
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
      <span style={{ minWidth: 0 }}>The widget is working.</span>
      <button type="button" onClick={() => setBroken(true)}>
        Trigger error
      </button>
    </div>
  );
};

/** Throws on every render while `fail` is true. */
const Thrower = ({ fail = true }: { fail?: boolean }) => {
  if (fail) throw new Error("Value must not be empty");
  return <p>Recovered content</p>;
};

const meta = {
  title: "Molecules/ErrorBoundary",
  component: ErrorBoundary,
  args: { onError: fn(), onReset: fn() },
  argTypes: { children: { control: false }, fallback: { control: false } },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 520, overflowWrap: "anywhere" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ErrorBoundary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <ErrorBoundary {...args}>
      <Fragile />
    </ErrorBoundary>
  ),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Trigger error" }));

    const alert = await canvas.findByRole("alert");
    await expect(alert).toHaveTextContent("Something went wrong");
    await expect(alert).toHaveTextContent("Could not read the response");
    await expect(args.onError).toHaveBeenCalledTimes(1);
    const [error, info] = (args.onError as ReturnType<typeof fn>).mock.calls[0];
    await expect(error.message).toBe("Could not read the response");
    await expect(typeof info.componentStack).toBe("string");

    // The stack is collapsed until "Details" is opened.
    const details = within(alert).getByRole("group");
    await expect(details).not.toHaveAttribute("open");
    await userEvent.click(within(alert).getByText("Details"));
    await expect(details).toHaveAttribute("open");
    await expect(within(alert).getByRole("region", { name: "Error details" })).toHaveTextContent(
      "Could not read the response"
    );

    // Try again remounts the children with fresh state.
    await userEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    await expect(canvas.queryByRole("alert")).toBeNull();
    await expect(canvas.getByText("The widget is working.")).toBeVisible();
    await expect(args.onReset).toHaveBeenCalledTimes(1);
  },
};

/** A render function gets the error and `reset`. */
export const CustomFallback: Story = {
  render: (args) => (
    <ErrorBoundary
      {...args}
      fallback={(error, reset) => (
        <div role="alert" style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <span style={{ minWidth: 0 }}>Oops: {error.message}</span>
          <button type="button" onClick={reset}>
            Reload section
          </button>
        </div>
      )}
    >
      <Fragile message="Chart data is invalid" />
    </ErrorBoundary>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Trigger error" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Oops: Chart data is invalid"
    );
    await userEvent.click(canvas.getByRole("button", { name: "Reload section" }));
    await expect(canvas.getByRole("button", { name: "Trigger error" })).toBeVisible();
  },
};

/** A plain element as fallback. */
export const StaticFallback: Story = {
  render: (args) => (
    <ErrorBoundary {...args} fallback={<p role="alert">This section is unavailable.</p>}>
      <Thrower />
    </ErrorBoundary>
  ),
  play: async ({ canvasElement, args }) => {
    await expect(within(canvasElement).getByRole("alert")).toHaveTextContent(
      "This section is unavailable."
    );
    await expect(args.onError).toHaveBeenCalled();
  },
};

/** Changing a value in `resetKeys` (e.g. the selected item) clears the error. */
export const ResetKeys: Story = {
  render: function Render(args) {
    const [fixed, setFixed] = useState(false);
    return (
      <div style={{ display: "grid", gap: 12 }}>
        <div>
          <button type="button" onClick={() => setFixed(true)}>
            Fix the input
          </button>
        </div>
        <ErrorBoundary {...args} resetKeys={[fixed]}>
          <Thrower fail={!fixed} />
        </ErrorBoundary>
      </div>
    );
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("alert")).toHaveTextContent("Value must not be empty");
    await userEvent.click(canvas.getByRole("button", { name: "Fix the input" }));
    await waitFor(() => expect(canvas.getByText("Recovered content")).toBeVisible());
    await expect(canvas.queryByRole("alert")).toBeNull();
    await expect(args.onReset).toHaveBeenCalledTimes(1);
  },
};

/** Long messages wrap inside the box. */
export const LongMessage: Story = {
  args: { title: "This panel failed to render" },
  render: (args) => (
    <div style={{ width: 280 }}>
      <ErrorBoundary {...args}>
        <Fragile message="Unexpected token at position 1532 in https://example.com/a/very/long/path/that/does/not/break/naturally/anywhere.json" />
      </ErrorBoundary>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Trigger error" }));
    const alert = await canvas.findByRole("alert");
    await expect(alert).toHaveTextContent("This panel failed to render");
    await expect(alert.scrollWidth).toBeLessThanOrEqual(alert.clientWidth);
  },
};

/** Dark theme (axe checks contrast here too). */
export const DarkTheme: Story = {
  globals: { theme: "dark" },
  render: (args) => (
    <ErrorBoundary {...args}>
      <Thrower />
    </ErrorBoundary>
  ),
};
