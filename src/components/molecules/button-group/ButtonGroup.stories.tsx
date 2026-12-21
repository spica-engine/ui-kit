import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import ButtonGroup from "./ButtonGroup";
import Button from "../../atoms/button/Button";
import Icon from "../../atoms/icon/Icon";

const onSelect = fn();

const meta = {
  title: "Molecules/ButtonGroup",
  component: ButtonGroup,
  args: {
    "aria-label": "Text alignment",
    orientation: "horizontal",
    attached: true,
    fullWidth: false,
    children: null,
  },
  argTypes: {
    orientation: { control: "inline-radio", options: ["horizontal", "vertical"] },
    children: { control: false },
  },
  render: (args) => (
    <ButtonGroup {...args}>
      <Button variant="outlined" color="default" onClick={() => onSelect("left")}>
        Left
      </Button>
      <Button variant="outlined" color="default" onClick={() => onSelect("center")}>
        Center
      </Button>
      <Button variant="outlined" color="default" onClick={() => onSelect("right")}>
        Right
      </Button>
    </ButtonGroup>
  ),
} satisfies Meta<typeof ButtonGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

const radii = (el: HTMLElement) => {
  const s = getComputedStyle(el);
  return {
    startStart: s.borderStartStartRadius,
    endStart: s.borderEndStartRadius,
    startEnd: s.borderStartEndRadius,
    endEnd: s.borderEndEndRadius,
  };
};

export const Default: Story = {
  play: async ({ canvasElement }) => {
    onSelect.mockClear();
    const canvas = within(canvasElement);
    const group = canvas.getByRole("group", { name: "Text alignment" });
    const [first, middle, last] = within(group).getAllByRole("button");

    // Inner corners are square, outer corners keep the button radius.
    await expect(radii(first).startEnd).toBe("0px");
    await expect(radii(first).startStart).not.toBe("0px");
    await expect(radii(middle)).toEqual({
      startStart: "0px",
      endStart: "0px",
      startEnd: "0px",
      endEnd: "0px",
    });
    await expect(radii(last).startStart).toBe("0px");
    await expect(radii(last).endEnd).not.toBe("0px");

    // Borders overlap: the buttons touch.
    const a = first.getBoundingClientRect();
    const b = middle.getBoundingClientRect();
    await expect(Math.abs(b.left - (a.right - 1))).toBeLessThanOrEqual(1);

    await userEvent.click(middle);
    await expect(onSelect).toHaveBeenCalledWith("center");
    await userEvent.tab();
    await expect(last).toHaveFocus();
  },
};

export const Spaced: Story = {
  args: { attached: false },
  play: async ({ canvasElement }) => {
    const [first, second] = within(canvasElement).getAllByRole("button");
    await expect(radii(first).startEnd).not.toBe("0px");
    await expect(second.getBoundingClientRect().left).toBeGreaterThan(
      first.getBoundingClientRect().right
    );
  },
};

export const Vertical: Story = {
  args: { orientation: "vertical", "aria-label": "Sort order" },
  render: (args) => (
    <ButtonGroup {...args}>
      <Button variant="outlined" color="default">
        Newest first
      </Button>
      <Button variant="outlined" color="default">
        Oldest first
      </Button>
      <Button variant="outlined" color="default">
        Alphabetical
      </Button>
    </ButtonGroup>
  ),
  play: async ({ canvasElement }) => {
    const [first, second] = within(canvasElement).getAllByRole("button");
    await expect(radii(first).endStart).toBe("0px");
    await expect(radii(second).startStart).toBe("0px");
    await expect(second.getBoundingClientRect().top).toBeGreaterThan(
      first.getBoundingClientRect().top
    );
  },
};

/** Solid primary actions with an icon-only button. */
export const SolidWithIcon: Story = {
  args: { "aria-label": "Save options" },
  render: (args) => (
    <ButtonGroup {...args}>
      <Button>Save</Button>
      <Button aria-label="More save options">
        <Icon name="chevronDown" size={14} />
      </Button>
    </ButtonGroup>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("group", { name: "Save options" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "More save options" })).toBeVisible();
  },
};

export const Disabled: Story = {
  render: (args) => (
    <ButtonGroup {...args}>
      <Button variant="outlined" color="default">
        Left
      </Button>
      <Button variant="outlined" color="default" disabled>
        Center
      </Button>
      <Button variant="outlined" color="default">
        Right
      </Button>
    </ButtonGroup>
  ),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button", { name: "Center" })).toBeDisabled();
  },
};

/** Long labels end in an ellipsis; the group never overflows its container. */
export const LongLabels: Story = {
  args: { fullWidth: true, "aria-label": "Views" },
  decorators: [
    (Story) => (
      <div style={{ width: 280 }}>
        <Story />
      </div>
    ),
  ],
  render: (args) => (
    <ButtonGroup {...args}>
      <Button variant="outlined" color="default">
        Everything that happened recently
      </Button>
      <Button variant="outlined" color="default">
        Only the items assigned to me
      </Button>
      <Button variant="outlined" color="default">
        Archived
      </Button>
    </ButtonGroup>
  ),
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole("group", { name: "Views" });
    await expect(group.scrollWidth).toBeLessThanOrEqual(group.clientWidth + 1);
  },
};

export const DarkTheme: Story = {
  globals: { theme: "dark" },
};

/** Outer corners follow the reading direction. */
export const RTL: Story = {
  globals: { direction: "rtl" },
  play: async ({ canvasElement }) => {
    const [first] = within(canvasElement).getAllByRole("button");
    // In RTL the first button is on the right: its rounded (inline-start) side is the right edge.
    await expect(getComputedStyle(first).borderTopRightRadius).not.toBe("0px");
    await expect(getComputedStyle(first).borderTopLeftRadius).toBe("0px");
  },
};
