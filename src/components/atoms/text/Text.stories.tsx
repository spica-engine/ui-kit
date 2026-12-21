import type { Meta, StoryObj } from "@storybook/react-vite";
import Text from "./Text";

const meta = {
  title: "Atoms/Text",
  component: Text,
  args: { children: "The quick brown fox jumps over the lazy dog", variant: "primary", size: "medium" },
  argTypes: {
    variant: { control: "inline-radio", options: ["primary", "secondary", "danger"] },
    size: { control: "select", options: ["xsmall", "small", "medium", "large", "xlarge"] },
    dimensionX: { control: "text", description: '"hug" | "fill" | number' },
    dimensionY: { control: "text", description: '"hug" | "fill" | number' },
    children: { control: "text" },
  },
} satisfies Meta<typeof Text>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Variants: Story = {
  render: (args) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {(["primary", "secondary", "danger"] as const).map((variant) => (
        <Text key={variant} {...args} variant={variant}>
          {variant}: {args.children}
        </Text>
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {(["xsmall", "small", "medium", "large", "xlarge"] as const).map((size) => (
        <Text key={size} {...args} size={size}>
          {size}: {args.children}
        </Text>
      ))}
    </div>
  ),
};

export const Danger: Story = {
  args: { variant: "danger", children: "This field is required" },
};
