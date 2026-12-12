import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import SelectOption from "./SelectOption";

const meta = {
  title: "Atoms/SelectOption",
  component: SelectOption,
  args: { option: "Option", onClick: fn() },
  argTypes: {
    option: {
      control: "object",
      description: "string | number | { value, label, description? }",
    },
    selected: { control: "boolean" },
    multiple: { control: "boolean", description: "Shows a checkbox (multi-select mode)" },
    disabled: { control: "boolean" },
  },
  decorators: [(Story) => <div style={{ width: 280, background: "var(--color-surface)" }}><Story /></div>],
} satisfies Meta<typeof SelectOption>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByText("Option"));
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
};

export const Selected: Story = { args: { selected: true } };

export const WithDescription: Story = {
  args: { option: { value: "en", label: "English", description: "Default" } },
  // KNOWN BUG: description uses --color-text-muted (#9ca3af) on white = 2.53:1 (axe color-contrast).
  parameters: { a11y: { test: "todo" } },
};

export const Multiple: Story = {
  args: { multiple: true, selected: true, option: { value: 1, label: "Checked option" } },
  play: async ({ canvasElement }) => {
    // KNOWN BUG (Checkbox): the native <input type="checkbox"> is `display: none`, so it is not in the
    // accessibility tree; query the DOM directly instead of by role.
    await expect(canvasElement.querySelector('input[type="checkbox"]')).toBeChecked();
  },
};

/** `disabled` is visual only: no aria-disabled, and onClick still fires. */
export const Disabled: Story = {
  args: { disabled: true },
  // KNOWN BUG: dimmed via opacity without aria-disabled, so axe flags color-contrast (1.72:1).
  parameters: { a11y: { test: "todo" } },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByText("Option"));
    // KNOWN BUG: SelectOption forwards onClick even when disabled.
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
};

export const MultiSelectList: Story = {
  render: (args) => {
    const options = ["Read", "Write", "Delete"];
    const [selected, setSelected] = useState<string[]>(["Read"]);
    return (
      <div>
        {options.map((opt) => (
          <SelectOption
            key={opt}
            {...args}
            option={opt}
            multiple
            selected={selected.includes(opt)}
            onClick={() =>
              setSelected((s) => (s.includes(opt) ? s.filter((x) => x !== opt) : [...s, opt]))
            }
          />
        ))}
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [read, write] = Array.from(
      canvasElement.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')
    );
    await expect(read).toBeChecked();
    await expect(write).not.toBeChecked();
    await userEvent.click(canvas.getByText("Write"));
    await expect(write).toBeChecked();
    await userEvent.click(canvas.getByText("Read"));
    await expect(read).not.toBeChecked();
  },
};
