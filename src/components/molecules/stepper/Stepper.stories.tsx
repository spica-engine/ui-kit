import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import Stepper, { StepperStep } from "./Stepper";

const steps: StepperStep[] = [
  { title: "Account", description: "Name and email" },
  { title: "Shipping", description: "Delivery address" },
  { title: "Extras", description: "Gift wrap, notes", optional: true },
  { title: "Review", description: "Confirm and pay" },
];

const meta = {
  title: "Molecules/Stepper",
  component: Stepper,
  args: { steps, activeStep: 1, orientation: "horizontal" },
  argTypes: {
    orientation: { control: "inline-radio", options: ["horizontal", "vertical"] },
    activeStep: { control: { type: "number", min: 0, max: 3 } },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 720 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Stepper>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Earlier steps are complete, the active one is `aria-current="step"`, later ones upcoming. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole("navigation", { name: "Progress" });
    const items = within(nav).getAllByRole("listitem");
    await expect(items).toHaveLength(4);
    await expect(items[1]).toHaveAttribute("aria-current", "step");
    await expect(items[0]).not.toHaveAttribute("aria-current");
    await expect(items[0]).toHaveTextContent(/Step 1, Account, completed/);
    await expect(items[1]).toHaveTextContent(/Step 2, Shipping, current/);
    await expect(items[2]).toHaveTextContent(/Step 3, Extras, not started, optional/);
    // Without onStepClick nothing is interactive.
    await expect(canvas.queryAllByRole("button")).toHaveLength(0);
  },
};

/** With `onStepClick`, completed steps become buttons; the current and upcoming ones stay plain. */
export const ClickableCompleted: Story = {
  args: { activeStep: 2, onStepClick: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const buttons = canvas.getAllByRole("button");
    await expect(buttons).toHaveLength(2);
    const account = canvas.getByRole("button", { name: "Step 1, Account, completed" });
    await expect(account).toHaveAccessibleDescription("Name and email");
    await userEvent.tab();
    await expect(account).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(args.onStepClick).toHaveBeenCalledWith(0, expect.objectContaining({ title: "Account" }));
    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: "Step 2, Shipping, completed" })).toHaveFocus();
  },
};

/** A wizard wired to the stepper: going back is possible by clicking a completed step. */
export const Interactive: Story = {
  render: (args) => {
    const [active, setActive] = useState(0);
    return (
      <div style={{ display: "grid", gap: 16 }}>
        <Stepper {...args} activeStep={active} onStepClick={(i) => setActive(i)} />
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, overflowWrap: "anywhere" }}>
          <button type="button" disabled={active === 0} onClick={() => setActive((a) => a - 1)}>
            Back
          </button>
          <button type="button" disabled={active === steps.length - 1} onClick={() => setActive((a) => a + 1)}>
            Next
          </button>
        </div>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Next" }));
    await userEvent.click(canvas.getByRole("button", { name: "Next" }));
    await expect(canvas.getAllByRole("listitem")[2]).toHaveAttribute("aria-current", "step");
    await userEvent.click(canvas.getByRole("button", { name: "Step 1, Account, completed" }));
    await expect(canvas.getAllByRole("listitem")[0]).toHaveAttribute("aria-current", "step");
  },
};

export const Vertical: Story = {
  args: { orientation: "vertical", activeStep: 2 },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 320 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("list")).toBeVisible();
    await expect(canvas.getAllByRole("listitem")[2]).toHaveTextContent(/Step 3, Extras, current, optional/);
  },
};

/** A step can carry its own status, e.g. a validation error. */
export const ErrorStep: Story = {
  args: {
    activeStep: 2,
    onStepClick: fn(),
    steps: [steps[0], { ...steps[1], status: "error", description: "Address is incomplete" }, steps[2], steps[3]],
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const shipping = canvas.getByRole("button", { name: "Step 2, Shipping, error" });
    await expect(shipping).toHaveAccessibleDescription("Address is incomplete");
    await userEvent.click(shipping);
    await expect(args.onStepClick).toHaveBeenCalledWith(1, expect.anything());
  },
};

/** In a narrow container the horizontal stepper collapses to "Step 2 of 4 · Title". */
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 320 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("list")).not.toBeInTheDocument();
    const summary = canvas.getByText("Step 2 of 4");
    await expect(summary).toBeVisible();
    await expect(summary.parentElement).toHaveTextContent(/Step 2 of 4 · , Shipping$/);
  },
};

/** Long titles end in an ellipsis horizontally and wrap vertically; nothing overflows. */
export const LongContent: Story = {
  args: {
    steps: [
      { title: "A remarkably long first step title that will not fit", description: "With a long description too" },
      { title: "Second step with an unusually verbose name" },
      { title: "Supercalifragilisticexpialidociouswordwithoutspaces" },
    ],
  },
  play: async ({ canvasElement }) => {
    const nav = within(canvasElement).getByRole("navigation");
    await expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth + 1);
    const title = within(canvasElement).getByText("A remarkably long first step title that will not fit");
    await expect(title).toHaveAttribute("title", "A remarkably long first step title that will not fit");
  },
};

export const LongContentVertical: Story = {
  args: { ...LongContent.args, orientation: "vertical" },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 220 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const nav = within(canvasElement).getByRole("navigation");
    await expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth + 1);
  },
};

export const AllComplete: Story = {
  args: { activeStep: 4 },
};

export const DarkTheme: Story = {
  args: {
    activeStep: 2,
    onStepClick: fn(),
    steps: [steps[0], { ...steps[1], status: "error" }, steps[2], steps[3]],
  },
  globals: { theme: "dark" },
};

export const DarkThemeVertical: Story = {
  args: { ...DarkTheme.args, orientation: "vertical" },
  globals: { theme: "dark" },
};

export const Compact: Story = {
  args: { activeStep: 2, orientation: "vertical" },
  globals: { density: "compact" },
};

export const RTL: Story = {
  args: {
    activeStep: 1,
    onStepClick: fn(),
    formatStepLabel: (n: number) => `الخطوة ${n}`,
    statusLabels: { complete: "مكتملة", current: "الحالية", upcoming: "لم تبدأ" },
    steps: [{ title: "الحساب" }, { title: "الشحن" }, { title: "المراجعة" }],
  },
  globals: { direction: "rtl" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "الخطوة 1, الحساب, مكتملة" })).toBeVisible();
  },
};
