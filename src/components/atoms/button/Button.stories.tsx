import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import Button from "./Button";
import Icon from "../icon/Icon";

const meta = {
  title: "Atoms/Button",
  component: Button,
  args: {
    children: "Button",
    onClick: fn(),
  },
  argTypes: {
    variant: {
      control: "select",
      options: ["solid", "outlined", "dashed", "filled", "text", "link", "icon"],
    },
    color: {
      control: "select",
      options: ["primary", "default", "success", "danger", "soft", "transparent"],
    },
    shape: { control: "inline-radio", options: ["default", "circle", "round", "chip"] },
    loading: { control: "boolean" },
    disabled: { control: "boolean" },
    fullWidth: { control: "boolean" },
    keepWidth: { control: "boolean" },
    children: { control: "text" },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole("button", { name: "Button" });
    await userEvent.click(button);
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
};

export const Variants: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {(["solid", "outlined", "dashed", "filled", "text", "link"] as const).map((variant) => (
        <Button key={variant} {...args} variant={variant}>
          {variant}
        </Button>
      ))}
    </div>
  ),
};

export const Colors: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {(["primary", "default", "success", "danger", "soft"] as const).map((color) => (
        <Button key={color} {...args} color={color}>
          {color}
        </Button>
      ))}
    </div>
  ),
};

export const Shapes: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <Button {...args} shape="default">Default</Button>
      <Button {...args} shape="round">Round</Button>
      <Button {...args} shape="chip">Chip</Button>
      <Button {...args} shape="circle" aria-label="Add">
        <Icon name="plus" />
      </Button>
    </div>
  ),
};

export const IconButton: Story = {
  args: { variant: "icon", children: <Icon name="delete" />, "aria-label": "Delete" },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole("button");
    await expect(button).toBeDisabled();
    await userEvent.click(button, { pointerEventsCheck: 0 });
    await expect(args.onClick).not.toHaveBeenCalled();
  },
};

export const Loading: Story = {
  args: { loading: true, "aria-label": "Loading" },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole("button");
    // While loading, the label is replaced by a spinner.
    await expect(button).not.toHaveTextContent("Button");
  },
};

export const FullWidth: Story = {
  args: { fullWidth: true },
};

/** Layout props (dimensionX/dimensionY) size the button and never leak to the DOM as attributes. */
export const LayoutProps: Story = {
  args: { dimensionX: 200, dimensionY: 40 },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole("button");
    await expect(button.getBoundingClientRect().width).toBe(200);
    await expect(button.getBoundingClientRect().height).toBe(40);
    await expect(button.hasAttribute("dimensionx")).toBe(false);
    await expect(button.hasAttribute("dimensionX")).toBe(false);
    await expect(button.className).not.toMatch(/undefined|false/);
  },
};

/** The button keeps its width while it shows the loading spinner. */
export const KeepsWidthWhileLoading: Story = {
  render: function Render(args) {
    const [loading, setLoading] = useState(false);
    return (
      <Button {...args} loading={loading} aria-label="Save changes" onClick={() => setLoading(true)}>
        Save changes
      </Button>
    );
  },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole("button", { name: "Save changes" });
    const width = button.getBoundingClientRect().width;
    await userEvent.click(button);
    await expect(button).toHaveAttribute("aria-busy", "true");
    await expect(button.getBoundingClientRect().width).toBe(width);
  },
};
