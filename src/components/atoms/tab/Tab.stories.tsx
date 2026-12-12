import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import Tab from "./Tab";
import Icon from "../icon/Icon";

const items = [
  { root: { children: "General" } },
  { root: { children: "Security" } },
  { root: { children: "Advanced" } },
];

const meta = {
  title: "Atoms/Tab",
  component: Tab,
  args: { type: "default", indicatorMode: "equal", items, value: 0, onChange: fn() },
  argTypes: {
    type: { control: "inline-radio", options: ["default", "underline", "window"] },
    indicatorMode: { control: "inline-radio", options: ["equal", "fit"] },
    value: { control: { type: "number", min: 0 }, description: "Active tab index (controlled)" },
    items: { control: "object", description: "FluidContainer props per tab (prefix / root / suffix)" },
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value ?? 0);
    useEffect(() => setValue(args.value ?? 0), [args.value]);
    return (
      <div style={{ width: 420 }}>
        <Tab
          {...args}
          value={value}
          onChange={(i) => {
            setValue(i);
            args.onChange?.(i);
          }}
        />
        <p data-testid="panel">Panel {value}</p>
      </div>
    );
  },
} satisfies Meta<typeof Tab>;

export default meta;
type Story = StoryObj<typeof meta>;

const switchTabs: Story["play"] = async ({ canvasElement, args }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByText("Security"));
  await expect(args.onChange).toHaveBeenLastCalledWith(1);
  await expect(canvas.getByTestId("panel")).toHaveTextContent("Panel 1");
  await userEvent.click(canvas.getByText("Advanced"));
  await expect(args.onChange).toHaveBeenLastCalledWith(2);
  await waitFor(() => expect(canvas.getByTestId("panel")).toHaveTextContent("Panel 2"));
};

export const Default: Story = { play: switchTabs };

export const Underline: Story = { args: { type: "underline" }, play: switchTabs };

export const Window: Story = { args: { type: "window" }, play: switchTabs };

export const FitIndicator: Story = { args: { type: "underline", indicatorMode: "fit" } };

export const WithIcons: Story = {
  args: {
    items: [
      { prefix: { children: <Icon name="cog" /> }, root: { children: "Settings" } },
      { prefix: { children: <Icon name="security" /> }, root: { children: "Policies" } },
    ],
  },
};

export const KeyboardNavigation: Story = {
  name: "Keyboard (not supported — known bug)",
  play: async ({ canvasElement, args }) => {
    // KNOWN BUG: tab items are plain <div>s (no role="tab", no tabIndex), so they
    // can't be reached or activated with the keyboard.
    await userEvent.tab();
    await expect(within(canvasElement).queryByRole("tab")).toBeNull();
    await userEvent.keyboard("{Enter}");
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};
