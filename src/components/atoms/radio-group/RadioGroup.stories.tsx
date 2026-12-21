import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import RadioGroup, { TypeRadioGroup } from "./RadioGroup";

const options = [
  { value: "daily", label: "Daily", description: "Runs once every day at midnight." },
  { value: "weekly", label: "Weekly", description: "Runs every Monday." },
  { value: "monthly", label: "Monthly", description: "Runs on the first day of the month." },
];

const onChange = fn();

const Controlled = (args: TypeRadioGroup) => {
  const [value, setValue] = useState(args.value);
  return (
    <RadioGroup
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
  title: "Atoms/RadioGroup",
  component: RadioGroup,
  args: { label: "Frequency", options, value: "daily", onChange: fn(), orientation: "vertical" },
  argTypes: {
    orientation: { control: "inline-radio", options: ["vertical", "horizontal"] },
  },
  render: (args) => <Controlled {...args} />,
} satisfies Meta<typeof RadioGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole("group", { name: "Frequency" });
    await expect(group).toBeVisible();
    const daily = canvas.getByRole("radio", { name: "Daily" });
    const weekly = canvas.getByRole("radio", { name: "Weekly" });
    await expect(daily).toBeChecked();
    await expect(weekly).toHaveAccessibleDescription("Runs every Monday.");

    await userEvent.click(canvas.getByText("Weekly"));
    await expect(weekly).toBeChecked();
    await expect(onChange).toHaveBeenLastCalledWith("weekly");

    // Native radios: arrow keys move focus and selection within the group.
    weekly.focus();
    await userEvent.keyboard("{ArrowDown}");
    const monthly = canvas.getByRole("radio", { name: "Monthly" });
    await expect(monthly).toHaveFocus();
    await expect(monthly).toBeChecked();
  },
};

export const Horizontal: Story = {
  args: {
    orientation: "horizontal",
    label: "Size",
    value: "m",
    options: [
      { value: "s", label: "Small" },
      { value: "m", label: "Medium" },
      { value: "l", label: "Large" },
    ],
  },
};

/** The legend stays available to assistive tech but is not shown. */
export const HiddenLabel: Story = {
  args: { hideLabel: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("group", { name: "Frequency" })).toBeInTheDocument();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    for (const radio of within(canvasElement).getAllByRole("radio")) {
      await expect(radio).toBeDisabled();
    }
  },
};

export const DisabledOption: Story = {
  args: {
    options: [...options.slice(0, 2), { ...options[2], disabled: true }],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("radio", { name: "Monthly" })).toBeDisabled();
    await expect(canvas.getByRole("radio", { name: "Daily" })).toBeEnabled();
  },
};

export const NoSelection: Story = {
  args: { value: undefined },
  play: async ({ canvasElement }) => {
    for (const radio of within(canvasElement).getAllByRole("radio")) {
      await expect(radio).not.toBeChecked();
    }
  },
};

/** Long labels and unbroken words wrap inside a narrow container. */
export const LongContent: Story = {
  args: {
    label: "Choose how notifications are delivered to everyone on the team",
    value: "a",
    options: [
      {
        value: "a",
        label: "Send a single digest email that summarises every change made during the day",
        description: "Recommended for large teams that prefer fewer interruptions throughout the working week.",
      },
      {
        value: "b",
        label: "averyveryverylongunbrokenidentifierthatshouldwrapinsteadofoverflowing",
        description: "https://example.com/some/really/long/path/that/keeps/going/and/going",
      },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ width: 240, border: "1px dashed var(--color-border-mid)" }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const box = canvasElement.querySelector("fieldset")!;
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
  },
};

export const DarkTheme: Story = {
  globals: { theme: "dark" },
};
