import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import RelationInput from "./RelationInput";

const ALL = Array.from({ length: 30 }, (_, i) => ({ label: `Entry ${i + 1}`, value: `id-${i + 1}` }));
const PAGE = 10;

const makeDataSource = () => {
  let loaded = PAGE;
  return {
    getOptions: fn(async () => {
      loaded = PAGE;
      return ALL.slice(0, PAGE);
    }),
    loadMoreOptions: fn(async () => {
      const next = ALL.slice(loaded, loaded + PAGE);
      loaded += PAGE;
      return next;
    }),
    searchOptions: fn(async (q: string) =>
      ALL.filter((o) => o.label.toLowerCase().includes(q.toLowerCase()))
    ),
  };
};

const meta = {
  title: "Atoms/RelationInput",
  component: RelationInput,
  args: {
    label: "Author",
    description: "Pick a related entry",
    multiple: false,
    disabled: false,
    totalOptionsLength: ALL.length,
    onChange: fn(),
    ...makeDataSource(),
  },
  argTypes: {
    label: { control: "text" },
    description: { control: "text" },
    errorMessage: { control: "text" },
    multiple: { control: "boolean", description: "onetomany when true" },
    disabled: { control: "boolean" },
    totalOptionsLength: { control: "number" },
    value: { control: "object" },
  },
  decorators: [
    (Story) => (
      <div style={{ width: 360, minHeight: 380 }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    // KNOWN BUG: role="option" items are not inside a role="listbox" (axe: aria-required-parent);
    // the role="button" trigger contains the "Clear selection" <button> (axe: nested-interactive);
    // results list is not keyboard-scrollable (axe: scrollable-region-focusable);
    // muted texts (#9ca3af) fail contrast (axe: color-contrast).
    a11y: { test: "todo" },
  },
} satisfies Meta<typeof RelationInput>;

export default meta;
type Story = StoryObj<typeof meta>;

const getTrigger = (el: HTMLElement) =>
  within(el).getAllByRole("button").find((b) => b.getAttribute("aria-haspopup") === "listbox")!;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const trigger = getTrigger(canvasElement);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(await canvas.findByRole("option", { name: "Entry 2" }));
    await expect(args.onChange).toHaveBeenLastCalledWith([{ label: "Entry 2", value: "id-2" }]);
    // Single mode closes after selection.
    await waitFor(() => expect(canvas.queryByRole("option")).not.toBeInTheDocument());
    await expect(trigger).toHaveTextContent("Entry 2");

    // Clear selection.
    await userEvent.click(canvas.getByRole("button", { name: "Clear selection" }));
    await expect(args.onChange).toHaveBeenLastCalledWith([]);
  },
};

export const Search: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(getTrigger(canvasElement));
    const search = await canvas.findByPlaceholderText("Search");
    await waitFor(() => expect(search).toHaveFocus());
    await userEvent.type(search, "Entry 25");
    await waitFor(() => expect(args.searchOptions).toHaveBeenCalledWith("Entry 25"));
    await waitFor(() => expect(canvas.getAllByRole("option")).toHaveLength(1));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(canvas.queryByPlaceholderText("Search")).not.toBeInTheDocument());
  },
};

export const Multiple: Story = {
  args: { multiple: true, label: "Tags" },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(getTrigger(canvasElement));
    await userEvent.click(await canvas.findByRole("option", { name: "Entry 1" }));
    await userEvent.click(canvas.getByRole("option", { name: "Entry 3" }));
    await expect(args.onChange).toHaveBeenLastCalledWith([
      { label: "Entry 1", value: "id-1" },
      { label: "Entry 3", value: "id-3" },
    ]);
    await expect(canvas.getByRole("option", { name: "Entry 3" })).toHaveAttribute("aria-selected", "true");
    // Toggle off.
    await userEvent.click(canvas.getByRole("option", { name: "Entry 1" }));
    await expect(args.onChange).toHaveBeenLastCalledWith([{ label: "Entry 3", value: "id-3" }]);
  },
};

export const KeyboardOpen: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.tab();
    await expect(getTrigger(canvasElement)).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(getTrigger(canvasElement)).toHaveAttribute("aria-expanded", "true");
  },
};

export const WithValue: Story = {
  args: { multiple: true, value: [ALL[0], ALL[4]] },
};

export const Disabled: Story = {
  args: { disabled: true, value: ALL[0] },
  play: async ({ canvasElement }) => {
    const trigger = getTrigger(canvasElement);
    await userEvent.click(trigger, { pointerEventsCheck: 0 });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toHaveAttribute("tabindex", "-1");
  },
};

export const Error: Story = {
  args: { errorMessage: "This field is required" },
};
