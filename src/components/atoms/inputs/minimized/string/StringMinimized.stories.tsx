import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import StringMinimizedInput from "./StringMinimized";

/**
 * Read-only display of a string value used in table cells.
 * The `onClear`, `options`, `inputProps` and `enumOnChange` props are accepted for API
 * compatibility but not rendered (and never leak onto the DOM).
 */
const meta = {
  title: "Atoms/Inputs/Minimized/StringMinimizedInput",
  component: StringMinimizedInput,
  args: { value: "Hello world" },
  argTypes: {
    value: { control: "text" },
  },
} satisfies Meta<typeof StringMinimizedInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Hello world")).toBeInTheDocument();
  },
};

export const Empty: Story = { args: { value: "" } };

/** Typed-but-unused props do not fall through to the DOM element. */
export const NoPropLeak: Story = {
  args: { inputProps: { placeholder: "x" }, options: [{ label: "a", value: "a" }], onClear: () => {} },
  play: async ({ canvasElement }) => {
    const el = within(canvasElement).getByText("Hello world").closest("div")!.parentElement!;
    await expect(el.getAttribute("inputprops")).toBeNull();
    await expect(el.getAttribute("options")).toBeNull();
    await expect(canvasElement.innerHTML).not.toContain("[object Object]");
  },
};

export const LongValue: Story = {
  args: {
    value:
      "A very long string value that would normally be truncated inside a narrow table cell of the bucket data view",
  },
  decorators: [(Story) => <div style={{ width: 200 }}><Story /></div>],
};
