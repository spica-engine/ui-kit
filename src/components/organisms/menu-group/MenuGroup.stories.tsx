import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import MenuGroup from "./MenuGroup";
import Button from "../../atoms/button/Button";
import Icon from "../../atoms/icon/Icon";

const onEdit = fn();
const onDuplicate = fn();
const onDelete = fn();

const options = {
  actions: {
    label: "Actions",
    value: (
      <>
        <Button variant="text" color="default" onClick={onEdit}>
          <Icon name="pencil" /> Edit
        </Button>
        <Button variant="text" color="default" onClick={onDuplicate}>
          <Icon name="contentCopy" /> Duplicate
        </Button>
      </>
    ),
  },
  danger: {
    label: "Danger zone",
    value: (
      <Button variant="text" color="danger" onClick={onDelete}>
        <Icon name="delete" /> Delete
      </Button>
    ),
  },
};

const meta = {
  title: "Organisms/MenuGroup",
  component: MenuGroup,
  args: { options, showDivider: true },
  parameters: {
    // KNOWN BUG: section labels use #9ca3af on white (2.53:1, axe color-contrast). The red
    // "Delete" text button (#ef4444 on white, 3.76:1) also fails.
    a11y: { test: "todo" },
  },
  argTypes: {
    showDivider: { control: "boolean" },
    dimensionX: { control: "number" },
    options: { control: false, description: "Record of sections: `{ label?, value?: ReactNode, className?, ...FlexElement props }`." },
  },
} satisfies Meta<typeof MenuGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /edit/i }));
    await expect(onEdit).toHaveBeenCalledTimes(1);
    await userEvent.click(canvas.getByRole("button", { name: /delete/i }));
    await expect(onDelete).toHaveBeenCalledTimes(1);
  },
};

export const WithoutDividers: Story = {
  args: { showDivider: false },
};

export const Empty: Story = {
  args: { options: {} },
};
