import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import InputHeader from "./InputHeader";
import Icon from "../icon/Icon";
import Text from "../text/Text";

const meta = {
  title: "Atoms/InputHeader",
  component: InputHeader,
  args: {
    prefix: { children: <Icon name="formatSize" size="sm" /> },
    root: { children: <Text>Title</Text> },
  },
  argTypes: {
    prefix: { control: false, description: "FlexElement props for the leading slot (icon)" },
    root: { control: false, description: "FlexElement props for the label slot" },
    suffix: { control: false, description: "FlexElement props for the trailing slot (actions)" },
    className: { control: "text" },
  },
  decorators: [(Story) => <div style={{ width: 360 }}><Story /></div>],
} satisfies Meta<typeof InputHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Title")).toBeVisible();
  },
};

export const WithSuffix: Story = {
  args: {
    suffix: { children: <Text variant="danger" size="small">Required</Text> },
  },
  // KNOWN BUG: Text variant="danger" (#ef4444) on the input background (#f7f7f7) = 3.51:1 (axe color-contrast).
  parameters: { a11y: { test: "todo" } },
};

export const LabelOnly: Story = {
  args: { prefix: undefined },
};
