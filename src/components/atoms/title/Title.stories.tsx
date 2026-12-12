import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import Title from "./Title";

const meta = {
  title: "Atoms/Title",
  component: Title,
  args: { children: "Page title", type: "h1" },
  argTypes: {
    type: { control: "inline-radio", options: ["h1", "h2", "h3", "h4", "h5", "h6"] },
    children: { control: "text" },
  },
} satisfies Meta<typeof Title>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("heading", { level: 1 })).toHaveTextContent("Page title");
  },
};

export const Levels: Story = {
  render: (args) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {(["h1", "h2", "h3", "h4", "h5", "h6"] as const).map((type) => (
        <Title key={type} {...args} type={type}>
          {`Heading ${type}`}
        </Title>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (let level = 1; level <= 6; level++) {
      await expect(within(canvasElement).getByRole("heading", { level })).toBeInTheDocument();
    }
  },
};
