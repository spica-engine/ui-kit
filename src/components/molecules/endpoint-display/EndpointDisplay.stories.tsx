import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import EndpointDisplay from "./EndpointDisplay";

const meta = {
  title: "Molecules/EndpointDisplay",
  component: EndpointDisplay,
  args: {
    method: "POST",
    url: "https://api.example.com/v1/orders",
    label: "Orders API",
  },
  decorators: [
    (Story) => (
      <div style={{ width: 460 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof EndpointDisplay>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("POST")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Copy Orders API URL" }));
    await expect(await canvas.findByText(/URL copied|Copy failed/)).toBeInTheDocument();
  },
};

export const Methods: Story = {
  render: () => (
    <div style={{ display: "grid", gap: 8 }}>
      {["GET", "POST", "PUT", "PATCH", "DELETE"].map((m) => (
        <EndpointDisplay key={m} method={m} url={`https://api.example.com/v1/orders`} />
      ))}
    </div>
  ),
};

/** Long URLs end in an ellipsis; the full URL is in the tooltip and is what gets copied. */
export const LongUrl: Story = {
  args: {
    method: "GET",
    url: "https://api.example.com/v1/orders?filter=%7B%22status%22%3A%22published%22%7D&limit=50&skip=100",
  },
};

export const WithoutMethod: Story = { args: { method: undefined, url: "wss://api.example.com/v1/orders" } };
