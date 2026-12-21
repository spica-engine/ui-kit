import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import Icon from "./Icon";
import { iconMap, type IconName } from "../../../utils/iconList";

const iconNames = Object.keys(iconMap) as IconName[];

const meta = {
  title: "Atoms/Icon",
  component: Icon,
  args: { name: "magnify" },
  argTypes: {
    name: { control: "select", options: iconNames },
    size: {
      control: "select",
      options: ["xs", "sm", "md", "lg", 32, 48],
      description: '"xs" | "sm" | "md" | "lg" or a pixel number',
    },
    color: { control: "color" },
    className: { control: "text" },
  },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("svg")).not.toBeNull();
  },
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
      {(["xs", "sm", "md", "lg", 32] as const).map((size) => (
        <Icon key={String(size)} {...args} size={size} />
      ))}
    </div>
  ),
};

export const CustomColor: Story = {
  args: { color: "#ef4444", size: "lg", name: "delete" },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("svg")).toHaveStyle({ color: "rgb(239, 68, 68)" });
  },
};

/** Unknown names fall back to the "help" icon. */
export const UnknownNameFallback: Story = {
  args: { name: "doesNotExist" as IconName },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("svg")).not.toBeNull();
  },
};

/** Every name in the `IconName` union. */
export const Gallery: Story = {
  parameters: { layout: "fullscreen" },
  render: (args) => (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
        gap: 8,
        padding: 16,
      }}
    >
      {iconNames.map((name) => (
        <div
          key={name}
          style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, padding: 8 }}
        >
          <Icon {...args} name={name} size="lg" />
          <code style={{ fontSize: 11, wordBreak: "break-all", textAlign: "center" }}>{name}</code>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getAllByText(/./, { selector: "code" })).toHaveLength(iconNames.length);
  },
};
