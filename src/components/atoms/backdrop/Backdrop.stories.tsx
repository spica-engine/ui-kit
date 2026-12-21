import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import Backdrop from "./Backdrop";

const meta = {
  title: "Atoms/Backdrop",
  component: Backdrop,
  args: { showBackdrop: true, onClick: fn() },
  argTypes: {
    showBackdrop: { control: "boolean", description: "Dim the area behind (adds the overlay colour)" },
    children: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Full-area overlay used behind Modal/Drawer/Popover. Rendered here inside a relatively positioned box.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div
        style={{ position: "relative", height: 200, transform: "translateZ(0)", overflow: "hidden" }}
        data-testid="frame"
      >
        <p style={{ padding: 16 }}>Content behind the backdrop</p>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Backdrop>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { "data-testid": "backdrop" } as never,
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByTestId("backdrop"));
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
};

export const Transparent: Story = { args: { showBackdrop: false } };
