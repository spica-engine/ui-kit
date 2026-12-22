import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import SsoButton from "./SSOButton";

const meta = {
  title: "Molecules/SsoButton",
  component: SsoButton,
  args: {
    icon: "google",
    label: "Continue with Google",
    onClick: fn(),
  },
  argTypes: {
    icon: { control: "select", options: ["google", "github", "facebook", "login", "key"] },
    label: { control: "text" },
  },
} satisfies Meta<typeof SsoButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Clicking marks the button as selected (check icon); clicking outside resets it. */
export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText("Continue with Google"));
    await expect(args.onClick).toHaveBeenCalledTimes(1);
    await expect(canvasElement.querySelector('[class*="clicked"]')).not.toBeNull();
    await userEvent.click(document.body);
    await expect(canvasElement.querySelector('[class*="clicked"]')).toBeNull();
  },
};

/** Exposed as a button: Tab focuses it, Enter/Space activate it. */
export const Keyboard: Story = {
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole("button", { name: "Continue with Google" });
    await userEvent.tab();
    await expect(button).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(args.onClick).toHaveBeenCalledTimes(1);
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await userEvent.keyboard(" ");
    await expect(args.onClick).toHaveBeenCalledTimes(2);
  },
};

export const Providers: Story = {
  render: (args) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <SsoButton {...args} icon="google" label="Continue with Google" />
      <SsoButton {...args} icon="github" label="Continue with GitHub" />
      <SsoButton {...args} icon="facebook" label="Continue with Facebook" />
    </div>
  ),
};
