import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import Toggle, { TypeToggle } from "./Toggle";

const onPressedChange = fn();

const Controlled = (args: TypeToggle) => {
  const [pressed, setPressed] = useState(!!args.pressed);
  return (
    <Toggle
      {...args}
      pressed={pressed}
      onPressedChange={(next) => {
        setPressed(next);
        onPressedChange(next);
      }}
    />
  );
};

const meta = {
  title: "Atoms/Toggle",
  component: Toggle,
  args: {
    children: "Show archived",
    pressed: false,
    size: "md",
    variant: "default",
    disabled: false,
  },
  argTypes: {
    size: { control: "inline-radio", options: ["sm", "md"] },
    variant: { control: "inline-radio", options: ["default", "outline"] },
  },
  render: (args) => <Controlled {...args} />,
} satisfies Meta<typeof Toggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    onPressedChange.mockClear();
    const toggle = within(canvasElement).getByRole("button", { name: "Show archived" });
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(onPressedChange).toHaveBeenLastCalledWith(true);
    // Keyboard: Space and Enter toggle.
    await userEvent.keyboard(" ");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await userEvent.keyboard("{Enter}");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
  },
};

export const Pressed: Story = { args: { pressed: true } };

export const Outline: Story = { args: { variant: "outline", icon: "filter", children: "Filters" } };

export const Small: Story = { args: { size: "sm", variant: "outline" } };

/** Icon-only toggles take their accessible name from `aria-label`. */
export const IconOnly: Story = {
  args: { icon: "formatBold", children: undefined, "aria-label": "Bold" },
  play: async ({ canvasElement }) => {
    const toggle = within(canvasElement).getByRole("button", { name: "Bold" });
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
  },
};

/** Uncontrolled: `defaultPressed` sets the initial state. */
export const Uncontrolled: Story = {
  args: { pressed: undefined },
  render: (args) => <Toggle {...args} defaultPressed onPressedChange={onPressedChange} />,
  play: async ({ canvasElement }) => {
    const toggle = within(canvasElement).getByRole("button", { name: "Show archived" });
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    onPressedChange.mockClear();
    const toggle = within(canvasElement).getByRole("button", { name: "Show archived" });
    await expect(toggle).toBeDisabled();
    await userEvent.click(toggle, { pointerEventsCheck: 0 });
    await expect(onPressedChange).not.toHaveBeenCalled();
  },
};

/** Long labels end in an ellipsis; the full text is in the title. */
export const LongLabel: Story = {
  args: { children: "Include items that were shared with me by other people", icon: "users" },
  decorators: [
    (Story) => (
      <div data-testid="box" style={{ width: 200 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const box = canvas.getByTestId("box");
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth + 1);
    await expect(canvas.getByRole("button")).toHaveAttribute(
      "title",
      "Include items that were shared with me by other people"
    );
  },
};

export const DarkTheme: Story = {
  globals: { theme: "dark" },
  render: (args) => (
    <div style={{ display: "flex", gap: 8 }}>
      <Toggle {...args}>Off</Toggle>
      <Toggle {...args} pressed>
        On
      </Toggle>
      <Toggle {...args} variant="outline" pressed>
        Outline on
      </Toggle>
    </div>
  ),
};

export const RTL: Story = {
  globals: { direction: "rtl" },
  args: { icon: "filter", children: "Filters", variant: "outline" },
};
