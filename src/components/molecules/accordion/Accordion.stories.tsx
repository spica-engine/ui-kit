import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import Accordion from "./Accordion";
import Icon from "../../atoms/icon/Icon";

const items = [
  { title: "General", content: <p>General settings content.</p>, icon: <Icon name="cog" /> },
  { title: "Security", content: <p>Security settings content.</p>, icon: <Icon name="lock" /> },
  { title: "Storage", content: <p>Storage settings content.</p>, icon: <Icon name="storage" /> },
];

const meta = {
  title: "Molecules/Accordion",
  component: Accordion,
  args: { items },
  argTypes: {
    defaultActiveIndex: {
      control: { type: "number", min: 0, max: 3 },
      description: "1-based index of the initially open item (0 = none).",
    },
    multiOpen: { control: "boolean" },
    bordered: { control: "boolean" },
    borderBottom: { control: "boolean" },
    disableSuffixIcon: { control: "boolean" },
    suffixOnHover: { control: "boolean" },
    noBackgroundOnFocus: { control: "boolean" },
    mountContent: { control: "inline-radio", options: ["always", "lazy"] },
    chevronSize: { control: "number" },
    titleSize: { control: "text" },
    titleWeight: { control: "number" },
    gap: { control: "number" },
    items: { control: "object" },
  },
  decorators: [(Story) => <div style={{ width: 400 }}><Story /></div>],
} satisfies Meta<typeof Accordion>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Single-open accordion. Item 1 is open by default (`defaultActiveIndex` is 1-based). */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const security = canvas.getByText("Security");
    await userEvent.click(security);
    // Opening another item closes the first one (single mode). The body stays mounted,
    // only its open class changes, so assert on the body wrapper class.
    const bodyOf = (text: string) => canvas.getByText(text).closest("p")!.parentElement!.parentElement!;
    await expect(bodyOf("Security settings content.").className).toMatch(/bodyOpen/);
    await expect(bodyOf("General settings content.").className).not.toMatch(/bodyOpen/);
    // Clicking the open header collapses it.
    await userEvent.click(security);
    await expect(bodyOf("Security settings content.").className).not.toMatch(/bodyOpen/);
  },
};

export const Bordered: Story = {
  args: { bordered: true },
};

export const MultiOpen: Story = {
  args: {
    multiOpen: true,
    defaultActiveIndex: 0,
    items: items.map((item, i) => ({ ...item, defaultOpen: i !== 1 })),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText("Security"));
    const bodies = canvasElement.querySelectorAll('[class*="bodyOpen"]');
    await expect(bodies.length).toBe(3);
  },
};

export const WithDisabledItem: Story = {
  args: {
    defaultActiveIndex: 0,
    items: [items[0], { ...items[1], disabled: true, title: "Security (disabled)" }, items[2]],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const header = canvas.getByRole("button", { name: "Security (disabled)" });
    await expect(header).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(canvas.getByText("Security (disabled)"), { pointerEventsCheck: 0 });
    await expect(canvasElement.querySelectorAll('[class*="bodyOpen"]').length).toBe(0);
  },
};

/** Headers are buttons with aria-expanded; Enter/Space toggle them. */
export const Keyboard: Story = {
  args: { defaultActiveIndex: 0 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const general = canvas.getByRole("button", { name: /General/ });
    await expect(general).toHaveAttribute("aria-expanded", "false");
    await userEvent.tab();
    await expect(general).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(general).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByRole("region", { name: /General/ })).toBeInTheDocument();
    await userEvent.tab();
    const security = canvas.getByRole("button", { name: /Security/ });
    await expect(security).toHaveFocus();
    await userEvent.keyboard(" ");
    await expect(security).toHaveAttribute("aria-expanded", "true");
    await expect(general).toHaveAttribute("aria-expanded", "false");
  },
};

export const LazyContent: Story = {
  args: { mountContent: "lazy", defaultActiveIndex: 0 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText("Storage settings content.")).toBeNull();
    await userEvent.click(canvas.getByText("Storage"));
    await expect(canvas.getByText("Storage settings content.")).toBeInTheDocument();
  },
};
