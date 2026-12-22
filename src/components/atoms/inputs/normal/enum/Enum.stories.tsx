import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import EnumInput from "./Enum";

const options = [
  { label: "Low", value: "low" },
  { label: "Medium", value: "medium" },
  { label: "High", value: "high" },
];

const meta = {
  title: "Atoms/Inputs/Normal/EnumInput",
  component: EnumInput,
  args: {
    label: "Priority",
    options,
    onChange: fn(),
  },
  argTypes: {
    label: { control: "text", description: "Field label shown before the value" },
    options: { control: "object" },
    value: { control: "text" },
    selectClassName: { control: "text" },
  },
  decorators: [(Story) => <div style={{ width: 320 }}><Story /></div>],
} satisfies Meta<typeof EnumInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByText("Priority"));
    await userEvent.click(await screen.findByText("High"));
    await waitFor(() => expect(args.onChange).toHaveBeenCalledWith("high"));
    await expect(within(canvasElement).getByText("High")).toBeInTheDocument();
  },
};

/** A pre-selected `value` is shown in the inner Select. */
export const Preselected: Story = {
  args: { value: "medium" },
  play: async ({ canvasElement }) => {
    const combobox = within(canvasElement).getByRole("combobox", { name: "Priority" });
    await expect(combobox).toHaveTextContent("Medium");
  },
};
