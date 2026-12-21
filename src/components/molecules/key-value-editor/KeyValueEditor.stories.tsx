import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import KeyValueEditor, { TypeKeyValueEditor, TypeKeyValuePair } from "./KeyValueEditor";

const Controlled = (args: Partial<TypeKeyValueEditor>) => {
  const [value, setValue] = useState<TypeKeyValuePair[]>(args.value ?? []);
  return <KeyValueEditor label="Environment variables" {...args} value={value} onChange={setValue} />;
};

const meta = {
  title: "Molecules/KeyValueEditor",
  component: KeyValueEditor,
  args: {
    label: "Environment variables",
    value: [
      { key: "API_URL", value: "https://api.example.com" },
      { key: "TIMEOUT", value: "30" },
    ],
    onChange: fn(),
    uppercaseKeys: true,
  },
  render: (args) => <Controlled {...args} />,
  decorators: [
    (Story) => (
      <div style={{ width: 460 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof KeyValueEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Add" }));
    const key3 = canvas.getByRole("textbox", { name: "Key 3" });
    await waitFor(() => expect(key3).toHaveFocus());
    await userEvent.type(key3, "timeout");
    // Keys are uppercased, and the duplicate is reported on the field.
    await expect(key3).toHaveValue("TIMEOUT");
    await expect(key3).toBeInvalid();
    await expect(key3).toHaveAccessibleDescription("Duplicate key");
    // Removing the duplicate clears the error.
    await userEvent.click(canvas.getAllByRole("button", { name: "Remove TIMEOUT" })[1]);
    await expect(canvas.getByRole("textbox", { name: "Key 2" })).toBeValid();
  },
};

/** Secret values are masked; each row has its own reveal toggle. */
export const Secret: Story = {
  args: {
    label: "Secrets",
    secret: true,
    value: [{ key: "STRIPE_KEY", value: "sk_live_51H8xyz" }],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText("Value of STRIPE_KEY");
    await expect(input).toHaveAttribute("type", "password");
    await userEvent.click(canvas.getByRole("button", { name: "Show value" }));
    await expect(input).toHaveAttribute("type", "text");
  },
};

export const Empty: Story = { args: { value: [] } };

export const Headers: Story = {
  args: {
    label: "Request headers",
    uppercaseKeys: false,
    keyPlaceholder: "Header",
    addLabel: "Add header",
    value: [{ key: "Authorization", value: "APIKEY 2b3f…" }],
    validateKey: (k: string) => (/^[A-Za-z0-9-]+$/.test(k) ? null : "Only letters, digits and dashes"),
  },
};
