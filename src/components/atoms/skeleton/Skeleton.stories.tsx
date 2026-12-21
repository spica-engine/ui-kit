import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import Skeleton from "./Skeleton";

const meta = {
  title: "Atoms/Skeleton",
  component: Skeleton,
  args: { width: 240, height: 12 },
  decorators: [
    (Story) => (
      <div style={{ width: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("[aria-hidden='true']")).not.toBeNull();
  },
};

export const TextLines: Story = { args: { lines: 3, width: undefined } };

export const Circle: Story = { args: { circle: true, width: 32, height: 32 } };

/** A loading table row: put aria-busy on the region that is loading. */
export const TableRows: Story = {
  render: () => (
    <div role="status" aria-busy="true" aria-label="Loading entries" style={{ display: "grid", gap: 14 }}>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <Skeleton circle width={24} />
          <Skeleton width="40%" />
          <Skeleton width="25%" />
          <Skeleton width={48} />
        </div>
      ))}
    </div>
  ),
};

export const Card: Story = {
  render: () => (
    <div
      aria-busy="true"
      style={{
        display: "grid",
        gap: 12,
        padding: 16,
        background: "var(--color-surface)",
        borderRadius: 8,
        border: "1px solid var(--color-border)",
      }}
    >
      <Skeleton width="50%" height={14} />
      <Skeleton lines={3} />
      <Skeleton height={120} radius={6} />
    </div>
  ),
};
