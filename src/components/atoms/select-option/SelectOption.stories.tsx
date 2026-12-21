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
  // Options must live inside a listbox.
  decorators: [
    (Story) => (
      <div role="listbox" aria-label="Options" style={{ width: 280, background: "var(--color-surface)" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SelectOption>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const option = within(canvasElement).getByRole("option", { name: "Option" });
    await expect(option).toHaveAttribute("aria-selected", "false");
    await userEvent.click(within(canvasElement).getByText("Option"));
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
};

export const Selected: Story = {
  args: { selected: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("option")).toHaveAttribute("aria-selected", "true");
  },
};

export const WithDescription: Story = {
  args: { option: { value: "en", label: "English", description: "Default" } },
};

export const Multiple: Story = {
  args: { multiple: true, selected: true, option: { value: 1, label: "Checked option" } },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("option", { name: "Checked option" })
    ).toHaveAttribute("aria-selected", "true");
  },
};

/** `disabled`: exposed as aria-disabled and clicks are ignored. */
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement, args }) => {
    await expect(within(canvasElement).getByRole("option")).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(within(canvasElement).getByText("Option"));
    await expect(args.onClick).not.toHaveBeenCalled();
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
    const read = canvas.getByRole("option", { name: "Read" });
    const write = canvas.getByRole("option", { name: "Write" });
    await expect(read).toHaveAttribute("aria-selected", "true");
    await expect(write).toHaveAttribute("aria-selected", "false");
    await userEvent.click(canvas.getByText("Write"));
    await expect(write).toHaveAttribute("aria-selected", "true");
    await userEvent.click(canvas.getByText("Read"));
    await expect(read).toHaveAttribute("aria-selected", "false");
  },
};
