import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within, screen } from "storybook/test";
import Directory from "./Directory";

const meta = {
  title: "Atoms/Directory",
  component: Directory,
  args: { directory: ["root", "images"], onChangeDirectory: fn() },
  argTypes: {
    directory: { control: "object", description: "Path segments; only the last two are shown inline" },
    onChangeDirectory: { description: "Called with the index of the clicked segment" },
  },
} satisfies Meta<typeof Directory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByText("root"));
    await expect(args.onChangeDirectory).toHaveBeenCalledWith(0);
  },
};

export const Single: Story = { args: { directory: ["root"] } };

/** More than two segments collapse into a "…" popover. */
export const Collapsed: Story = {
  args: { directory: ["root", "media", "2026", "december", "photos"] },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText("media")).not.toBeInTheDocument();
    await expect(canvas.getByText("photos")).toBeInTheDocument();
    await userEvent.click(canvas.getByText("photos"));
    await expect(args.onChangeDirectory).toHaveBeenLastCalledWith(4);
    // The "…" trigger is a named button, reachable and operable with the keyboard.
    const more = canvas.getByRole("button", { name: "Show parent folders" });
    more.focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.click(await screen.findByText("media"));
    await expect(args.onChangeDirectory).toHaveBeenLastCalledWith(1);
  },
};

/** Segments are buttons: Tab + Enter navigate. */
export const Keyboard: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: "root" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(args.onChangeDirectory).toHaveBeenCalledWith(0);
    await expect(canvas.getByRole("button", { name: "images" })).toHaveAttribute(
      "aria-current",
      "location"
    );
  },
};
