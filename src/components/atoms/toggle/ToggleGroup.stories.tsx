import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import ToggleGroup, { TypeToggleGroup, TypeToggleGroupItem } from "./ToggleGroup";

const onValueChange = fn();

const formatItems: TypeToggleGroupItem[] = [
  { value: "bold", icon: "formatBold", "aria-label": "Bold" },
  { value: "italic", icon: "formatItalic", "aria-label": "Italic" },
  { value: "underline", icon: "formatUnderlined", "aria-label": "Underline" },
];

const alignItems: TypeToggleGroupItem[] = [
  { value: "start", label: "Start" },
  { value: "center", label: "Center" },
  { value: "end", label: "End" },
];

/** Keeps the value in local state so the stories are interactive. */
const Controlled = (args: TypeToggleGroup) => {
  const [value, setValue] = useState(args.value);
  if (args.type === "multiple") {
    return (
      <ToggleGroup
        {...args}
        value={value as string[]}
        onValueChange={(next: string[]) => {
          setValue(next);
          onValueChange(next);
        }}
      />
    );
  }
  return (
    <ToggleGroup
      {...args}
      value={value as string}
      onValueChange={(next: string) => {
        setValue(next);
        onValueChange(next);
      }}
    />
  );
};

const meta = {
  title: "Atoms/ToggleGroup",
  component: ToggleGroup,
  args: {
    type: "single",
    "aria-label": "Text alignment",
    items: alignItems,
    value: "start",
    size: "md",
    variant: "default",
  },
  argTypes: {
    size: { control: "inline-radio", options: ["sm", "md"] },
    variant: { control: "inline-radio", options: ["default", "outline"] },
    orientation: { control: "inline-radio", options: ["horizontal", "vertical"] },
    items: { control: false },
  },
  render: (args) => <Controlled {...args} />,
} satisfies Meta<typeof ToggleGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    onValueChange.mockClear();
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("group", { name: "Text alignment" })).toBeVisible();
    const start = canvas.getByRole("button", { name: "Start" });
    const center = canvas.getByRole("button", { name: "Center" });
    await expect(start).toHaveAttribute("aria-pressed", "true");
    await expect(start).toHaveAttribute("tabindex", "0");
    await expect(center).toHaveAttribute("tabindex", "-1");

    await userEvent.click(center);
    await expect(onValueChange).toHaveBeenLastCalledWith("center");
    await expect(center).toHaveAttribute("aria-pressed", "true");
    await expect(start).toHaveAttribute("aria-pressed", "false");

    // Clicking the pressed item clears a single group (unless `required`).
    await userEvent.click(center);
    await expect(onValueChange).toHaveBeenLastCalledWith("");
    await expect(center).toHaveAttribute("aria-pressed", "false");
  },
};

/** Arrow keys move focus only; Space/Enter toggles. Tab leaves the group in one step. */
export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    onValueChange.mockClear();
    const canvas = within(canvasElement);
    const start = canvas.getByRole("button", { name: "Start" });
    const center = canvas.getByRole("button", { name: "Center" });
    const end = canvas.getByRole("button", { name: "End" });

    await userEvent.tab();
    await expect(start).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(center).toHaveFocus();
    await expect(center).toHaveAttribute("tabindex", "0");
    await expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    await expect(start).toHaveFocus(); // wraps
    await userEvent.keyboard("{ArrowLeft}");
    await expect(end).toHaveFocus();
    await userEvent.keyboard("{Home}");
    await expect(start).toHaveFocus();
    await userEvent.keyboard("{End}");
    await expect(end).toHaveFocus();
    await userEvent.keyboard(" ");
    await expect(onValueChange).toHaveBeenLastCalledWith("end");
    await expect(end).toHaveAttribute("aria-pressed", "true");

    await userEvent.tab();
    await expect(canvasElement.contains(document.activeElement)).toBe(false);
  },
};

/** `multiple`: each item toggles independently; the value keeps the items' order. */
export const Multiple: Story = {
  args: { type: "multiple", "aria-label": "Text formatting", items: formatItems, value: ["italic"] },
  play: async ({ canvasElement }) => {
    onValueChange.mockClear();
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Underline" }));
    await expect(onValueChange).toHaveBeenLastCalledWith(["italic", "underline"]);
    await userEvent.click(canvas.getByRole("button", { name: "Bold" }));
    await expect(onValueChange).toHaveBeenLastCalledWith(["bold", "italic", "underline"]);
    await userEvent.click(canvas.getByRole("button", { name: "Italic" }));
    await expect(onValueChange).toHaveBeenLastCalledWith(["bold", "underline"]);
    await expect(canvas.getByRole("button", { name: "Italic" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  },
};

/** `required`: a single group always keeps one item pressed. */
export const Required: Story = {
  args: { required: true },
  play: async ({ canvasElement }) => {
    onValueChange.mockClear();
    const start = within(canvasElement).getByRole("button", { name: "Start" });
    await userEvent.click(start);
    await expect(onValueChange).not.toHaveBeenCalled();
    await expect(start).toHaveAttribute("aria-pressed", "true");
  },
};

export const Outline: Story = {
  args: { variant: "outline", type: "multiple", "aria-label": "Text formatting", items: formatItems, value: ["bold"] },
};

export const Small: Story = { args: { size: "sm" } };

export const Vertical: Story = {
  args: { orientation: "vertical", variant: "outline" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole("button", { name: "Start" }).focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(canvas.getByRole("button", { name: "Center" })).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    await expect(canvas.getByRole("button", { name: "Start" })).toHaveFocus();
  },
};

/** Disabled items are skipped by the arrow keys. */
export const DisabledItem: Story = {
  args: {
    items: [
      { value: "start", label: "Start" },
      { value: "center", label: "Center", disabled: true },
      { value: "end", label: "End" },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Center" })).toBeDisabled();
    canvas.getByRole("button", { name: "Start" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByRole("button", { name: "End" })).toHaveFocus();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    for (const button of within(canvasElement).getAllByRole("button")) {
      await expect(button).toBeDisabled();
    }
  },
};

/** Long labels end in an ellipsis inside a narrow container. */
export const LongLabels: Story = {
  args: {
    "aria-label": "Visibility",
    value: "a",
    items: [
      { value: "a", label: "Everything that happened recently" },
      { value: "b", label: "Only the items assigned to me personally" },
      { value: "c", label: "Archived" },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ width: 260 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole("group");
    await expect(group.getBoundingClientRect().width).toBeLessThanOrEqual(261);
    await expect(group.scrollWidth).toBeLessThanOrEqual(group.clientWidth + 1);
    await expect(
      canvas.getByRole("button", { name: "Only the items assigned to me personally" })
    ).toHaveAttribute("title", "Only the items assigned to me personally");
  },
};

export const DarkTheme: Story = {
  globals: { theme: "dark" },
  render: (args) => (
    <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
      <Controlled {...args} />
      <Controlled
        size={args.size}
        type="multiple"
        variant="outline"
        aria-label="Text formatting"
        items={formatItems}
        value={["bold"]}
      />
    </div>
  ),
};

/** In right-to-left layouts ArrowLeft moves to the next item (visually to the left). */
export const RTL: Story = {
  globals: { direction: "rtl" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(document.documentElement.dir).toBe("rtl"));
    const start = canvas.getByRole("button", { name: "Start" });
    const center = canvas.getByRole("button", { name: "Center" });
    // The first item sits on the right.
    await expect(start.getBoundingClientRect().left).toBeGreaterThan(
      center.getBoundingClientRect().left
    );
    start.focus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(center).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(start).toHaveFocus();
  },
};
