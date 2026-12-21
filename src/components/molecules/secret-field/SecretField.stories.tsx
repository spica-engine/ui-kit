import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import SecretField, { TypeSecretField } from "./SecretField";

const meta = {
  title: "Molecules/SecretField",
  component: SecretField,
  args: {
    label: "API key",
    value: "406bus18l2yiufdq3f9a",
    revealLast: 4,
    meta: "Created 12 March 2026 · last used 2 hours ago",
  },
  decorators: [
    (Story) => (
      <div style={{ width: 420 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SecretField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Read-only: masked (last 4 visible), reveal and copy. */
export const ReadOnly: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const value = canvasElement.querySelector("output")!;
    await expect(value.textContent).toMatch(/^•+3f9a$/);
    await userEvent.click(canvas.getByRole("button", { name: "Show API key" }));
    await expect(value).toHaveTextContent("406bus18l2yiufdq3f9a");
    await expect(canvas.getByRole("button", { name: "Hide API key" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(canvas.getByRole("button", { name: "Copy API key" }));
    await expect(await canvas.findByText(/API key copied|Copy failed/)).toBeInTheDocument();
  },
};

const Editable = (args: TypeSecretField) => {
  const [v, setV] = useState("");
  return <SecretField {...args} value={v} onChange={setV} />;
};

export const Editable_: Story = {
  name: "Editable",
  args: { label: "Signing secret", meta: undefined, placeholder: "Paste the signing secret" },
  render: (args) => <Editable {...args} />,
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByLabelText("Signing secret");
    await expect(input).toHaveAttribute("type", "password");
    await userEvent.type(input, "whsec_123");
    await expect(input).toHaveValue("whsec_123");
  },
};

export const WithRotate: Story = {
  args: { action: { label: "Rotate", onClick: fn() }, meta: "Last rotated 41 days ago" },
};
