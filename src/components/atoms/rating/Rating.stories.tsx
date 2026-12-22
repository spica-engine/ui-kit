import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import Rating, { TypeRating } from "./Rating";

const onChange = fn();

const Controlled = (args: TypeRating) => {
  const [value, setValue] = useState(args.value);
  return (
    <Rating
      {...args}
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
};

const meta = {
  title: "Atoms/Rating",
  component: Rating,
  args: {
    value: 3,
    max: 5,
    allowHalf: false,
    readOnly: false,
    disabled: false,
    size: "md",
    label: "Overall rating",
  },
  argTypes: {
    size: { control: "inline-radio", options: ["sm", "md", "lg"] },
    icon: { control: false },
  },
  render: (args) => <Controlled {...args} />,
} satisfies Meta<typeof Rating>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    onChange.mockClear();
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("radiogroup", { name: "Overall rating" })).toBeVisible();
    const three = canvas.getByRole("radio", { name: "3 stars" });
    await expect(three).toHaveAttribute("aria-checked", "true");
    await expect(three).toHaveAttribute("tabindex", "0");
    await expect(canvas.getByRole("radio", { name: "1 star" })).toHaveAttribute("tabindex", "-1");

    await userEvent.click(canvas.getByRole("radio", { name: "4 stars" }));
    await expect(onChange).toHaveBeenLastCalledWith(4);
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByRole("radio", { name: "5 stars" })).toHaveFocus();
    await expect(onChange).toHaveBeenLastCalledWith(5);
    // No wrapping past the ends.
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByRole("radio", { name: "5 stars" })).toHaveAttribute(
      "aria-checked",
      "true"
    );
    await userEvent.keyboard("{Home}");
    await expect(onChange).toHaveBeenLastCalledWith(1);
    await userEvent.keyboard("{End}");
    await expect(onChange).toHaveBeenLastCalledWith(5);
    await userEvent.keyboard("{ArrowDown}");
    await expect(onChange).toHaveBeenLastCalledWith(4);

    // Roving tabindex: Tab leaves the group in one step.
    await userEvent.tab();
    await expect(canvasElement.contains(document.activeElement)).toBe(false);
  },
};

/** Half steps: each star has two choices ("2.5 stars", "3 stars"). */
export const HalfStars: Story = {
  args: { allowHalf: true, value: 2.5 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("radio")).toHaveLength(10);
    const half = canvas.getByRole("radio", { name: "2.5 stars" });
    await expect(half).toHaveAttribute("aria-checked", "true");
    half.focus();
    await userEvent.keyboard("{ArrowUp}");
    await expect(canvas.getByRole("radio", { name: "3 stars" })).toHaveAttribute(
      "aria-checked",
      "true"
    );
    await userEvent.keyboard("{ArrowLeft}");
    await expect(canvas.getByRole("radio", { name: "2.5 stars" })).toHaveFocus();
    await userEvent.keyboard("{Home}");
    await expect(canvas.getByRole("radio", { name: "0.5 stars" })).toHaveAttribute(
      "aria-checked",
      "true"
    );
  },
};

/** Pointer hover previews the value without changing it. */
export const HoverPreview: Story = {
  args: { value: 1 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.hover(canvas.getByRole("radio", { name: "4 stars" }));
    await expect(canvas.getByRole("radio", { name: "1 star" })).toHaveAttribute(
      "aria-checked",
      "true"
    );
    await userEvent.unhover(canvas.getByRole("radiogroup"));
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true, value: 3.5, label: undefined },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("img", { name: "Rated 3.5 out of 5" })).toBeVisible();
    await expect(canvas.queryByRole("radio")).not.toBeInTheDocument();
  },
};

/** Fractional values are drawn exactly in read-only mode. */
export const ReadOnlyFractional: Story = {
  args: { readOnly: true, value: 4.27, label: "Average", size: "sm" },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("img", { name: "Average: Rated 4.3 out of 5" })
    ).toBeVisible();
  },
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <Rating {...args} size="sm" label="Small" />
      <Rating {...args} size="md" label="Medium" />
      <Rating {...args} size="lg" label="Large" />
    </div>
  ),
};

export const TenStars: Story = {
  args: { max: 10, value: 7 },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("radio", { name: "7 stars" })).toHaveAttribute(
      "aria-checked",
      "true"
    );
  },
};

/** A custom shape drawn with currentColor. */
export const CustomIcon: Story = {
  args: {
    label: "Affection",
    value: 2,
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 21.35 10.55 20C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54z" />
      </svg>
    ),
    getValueLabel: (v: number) => `${v} of 5 hearts`,
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("radio", { name: "2 of 5 hearts" })
    ).toHaveAttribute("aria-checked", "true");
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    for (const radio of within(canvasElement).getAllByRole("radio")) {
      await expect(radio).toBeDisabled();
    }
  },
};

/** Wraps instead of overflowing a narrow container. */
export const NarrowContainer: Story = {
  args: { max: 10, size: "lg", value: 6 },
  decorators: [
    (Story) => (
      <div style={{ width: 160 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole("radiogroup");
    await expect(group.getBoundingClientRect().width).toBeLessThanOrEqual(161);
  },
};

export const DarkTheme: Story = {
  globals: { theme: "dark" },
  args: { allowHalf: true, value: 3.5 },
};

/** In right-to-left layouts the stars fill from the right and ArrowLeft increases. */
export const RTL: Story = {
  globals: { direction: "rtl" },
  args: { allowHalf: true, value: 2.5 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole("radio", { name: "2.5 stars" }).focus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(canvas.getByRole("radio", { name: "3 stars" })).toHaveAttribute(
      "aria-checked",
      "true"
    );
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    await expect(canvas.getByRole("radio", { name: "2 stars" })).toHaveAttribute(
      "aria-checked",
      "true"
    );
  },
};
