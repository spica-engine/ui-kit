import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import ListRow from "./ListRow";
import Icon from "../icon/Icon";
import Button from "../button/Button";

const meta = {
  title: "Atoms/ListRow",
  component: ListRow,
  subcomponents: { "ListRow.Cell": ListRow.Cell },
  args: {
    children: [
      <ListRow.Cell key="icon"><Icon name="folder" /></ListRow.Cell>,
      <ListRow.Cell key="name" dimensionX="fill" alignment="leftCenter">images</ListRow.Cell>,
      <ListRow.Cell key="size">12 files</ListRow.Cell>,
    ],
  },
  argTypes: {
    gap: { control: { type: "number", min: 0 } },
    alignment: {
      control: "select",
      options: ["leftTop", "top", "rightTop", "leftCenter", "center", "rightCenter", "leftBottom", "bottom", "rightBottom"],
    },
    children: { control: false },
  },
  decorators: [(Story) => <div style={{ width: 420 }}><Story /></div>],
} satisfies Meta<typeof ListRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithAction: Story = {
  args: {
    children: [
      <ListRow.Cell key="name" dimensionX="fill" alignment="leftCenter">report.pdf</ListRow.Cell>,
      <ListRow.Cell key="action">
        <Button variant="icon" color="transparent" aria-label="Delete report.pdf" onClick={fn()}>
          <Icon name="delete" />
        </Button>
      </ListRow.Cell>,
    ],
  },
};

export const Clickable: Story = {
  args: { onClick: fn() },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByText("images"));
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
};
