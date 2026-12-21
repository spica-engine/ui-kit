import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import OtpInput, { TypeOtpInput } from "./OtpInput";

const onComplete = fn();

const Controlled = (args: Partial<TypeOtpInput>) => {
  const [value, setValue] = useState(args.value ?? "");
  return <OtpInput {...args} value={value} onChange={setValue} onComplete={onComplete} />;
};

const meta = {
  title: "Molecules/OtpInput",
  component: OtpInput,
  args: { value: "", onChange: fn(), length: 6 },
  render: (args) => <Controlled {...args} />,
  decorators: [
    (Story) => (
      <div style={{ width: 340 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof OtpInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("group", { name: "Verification code" })).toBeVisible();
    const first = canvas.getByRole("textbox", { name: "Character 1 of 6" });
    await userEvent.click(first);
    await userEvent.keyboard("12a3");
    // Letters are ignored in numeric mode; focus advanced after each digit.
    await expect(canvas.getByRole("textbox", { name: "Character 4 of 6" })).toHaveFocus();
    await userEvent.keyboard("{Backspace}");
    await expect(canvas.getByRole("textbox", { name: "Character 3 of 6" })).toHaveValue("");
  },
};

/** Pasting the whole code fills every box and fires onComplete. */
export const Paste: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("textbox", { name: "Character 1 of 6" }));
    await userEvent.paste("482 913");
    await expect(canvas.getByRole("textbox", { name: "Character 6 of 6" })).toHaveValue("3");
    await expect(onComplete).toHaveBeenCalledWith("482913");
  },
};

export const Invalid: Story = { args: { value: "123456", invalid: true } };

export const Alphanumeric: Story = { args: { mode: "alphanumeric", length: 8, value: "AB12" } };

export const Disabled: Story = { args: { value: "4821", disabled: true } };
