import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import BucketFieldPopup from "./BucketFieldPopup";

/**
 * Static list of bucket field types.
 *
 * KNOWN BUG: the component ignores all props and its item click handler returns the type
 * without calling anything, so a consumer cannot react to a selection.
 */
const meta = {
  title: "Atoms/BucketFieldPopup",
  component: BucketFieldPopup,
} satisfies Meta<typeof BucketFieldPopup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const label of ["String", "Number", "Date", "Boolean", "Relation", "File", "RichText"]) {
      await expect(canvas.getByText(label)).toBeInTheDocument();
    }
  },
};
