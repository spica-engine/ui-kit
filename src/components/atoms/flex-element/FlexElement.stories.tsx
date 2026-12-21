import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import FlexElement from "./FlexElement";

const alignments = [
  "leftTop",
  "top",
  "rightTop",
  "leftCenter",
  "center",
  "rightCenter",
  "leftBottom",
  "bottom",
  "rightBottom",
] as const;

const Box = ({ label }: { label: string }) => (
  <div style={{ padding: "6px 10px", background: "var(--color-surface-3)", borderRadius: 4 }}>{label}</div>
);

const meta = {
  title: "Atoms/FlexElement",
  component: FlexElement,
  args: {
    children: [<Box key="a" label="A" />, <Box key="b" label="B" />, <Box key="c" label="C" />],
    style: { border: "1px dashed var(--color-border-mid)" },
  },
  argTypes: {
    alignment: { control: "select", options: alignments },
    direction: { control: "inline-radio", options: ["horizontal", "vertical", "wrap"] },
    dimensionX: { control: "text", description: '"fill" | "hug" | number (px)' },
    dimensionY: { control: "text", description: '"fill" | "hug" | number (px)' },
    gap: { control: { type: "number", min: 0, step: 1 } },
    children: { control: false },
  },
} satisfies Meta<typeof FlexElement>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Vertical: Story = {
  args: { direction: "vertical", gap: 10 },
};

export const Wrap: Story = {
  args: {
    direction: "wrap",
    dimensionX: 160,
    children: Array.from({ length: 8 }, (_, i) => <Box key={i} label={`Item ${i + 1}`} />),
  },
};

export const FixedSize: Story = {
  args: { dimensionX: 300, dimensionY: 120 },
};

export const Alignments: Story = {
  render: (args) => (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 160px)", gap: 8 }}>
      {alignments.map((alignment) => (
        <FlexElement {...args} key={alignment} alignment={alignment} dimensionX={160} dimensionY={80}>
          <Box label={alignment} />
        </FlexElement>
      ))}
    </div>
  ),
};

export const Clickable: Story = {
  args: { onClick: fn(), children: <Box label="Click me" /> },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByText("Click me"));
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
};

/** FlexElement renders nothing when it has no children. */
export const Empty: Story = {
  args: { children: undefined, "data-testid": "empty" } as never,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByTestId("empty")).toBeNull();
  },
};
