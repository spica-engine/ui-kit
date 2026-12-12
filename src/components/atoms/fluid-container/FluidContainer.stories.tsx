import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import FluidContainer from "./FluidContainer";
import Icon from "../icon/Icon";

const meta = {
  title: "Atoms/FluidContainer",
  component: FluidContainer,
  args: {
    dimensionX: 360,
    style: { border: "1px dashed var(--color-border-mid)", padding: 6 },
    prefix: { children: <Icon name="magnify" /> },
    root: { children: <span>Root content</span> },
    suffix: { children: <Icon name="chevronDown" /> },
  },
  argTypes: {
    mode: {
      control: "inline-radio",
      options: ["hug", "fill", "middle"],
      description: "How the root section sizes itself (fill = takes remaining width, middle = centered)",
    },
    alignment: {
      control: "select",
      options: ["leftTop", "top", "rightTop", "leftCenter", "center", "rightCenter", "leftBottom", "bottom", "rightBottom"],
    },
    gap: { control: { type: "number", min: 0 } },
    prefix: { control: false },
    root: { control: false },
    suffix: { control: false },
  },
} satisfies Meta<typeof FluidContainer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Root content")).toBeVisible();
  },
};

export const Fill: Story = { args: { mode: "fill" } };

export const Middle: Story = { args: { mode: "middle" } };

export const RootOnly: Story = {
  args: { prefix: undefined, suffix: undefined },
};
