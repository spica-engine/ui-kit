import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import Json from "./Json";

const meta = {
  title: "Atoms/Json",
  component: Json,
  args: {
    data: {
      _id: "64f1c2a9e1",
      title: "Hello",
      published: true,
      tags: ["news", "release"],
      author: { name: "Jane", age: 31 },
    },
  },
  argTypes: {
    data: { control: "object", description: "Object rendered with JSON.stringify(data, null, 2)" },
  },
} satisfies Meta<typeof Json>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/"title": "Hello"/)).toBeInTheDocument();
  },
};

export const Empty: Story = { args: { data: {} } };
