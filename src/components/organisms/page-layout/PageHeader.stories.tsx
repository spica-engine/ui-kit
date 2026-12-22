import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import PageHeader from "./PageHeader";
import Button from "../../atoms/button/Button";

const Breadcrumbs = () => (
  <nav aria-label="Breadcrumb">
    <ol style={{ display: "flex", flexWrap: "wrap", gap: 6, margin: 0, padding: 0, listStyle: "none", minWidth: 0 }}>
      <li>
        <a href="#home" style={{ color: "inherit" }}>
          Home
        </a>
      </li>
      <li aria-hidden="true">/</li>
      <li>
        <a href="#reports" style={{ color: "inherit" }}>
          Reports
        </a>
      </li>
      <li aria-hidden="true">/</li>
      <li aria-current="page">Monthly summary</li>
    </ol>
  </nav>
);

const Actions = () => (
  <>
    <Button variant="outlined">Export</Button>
    <Button>New report</Button>
  </>
);

const meta = {
  title: "Organisms/PageHeader",
  component: PageHeader,
  args: {
    title: "Monthly summary",
    description: "Revenue, signups and churn for the selected month.",
    breadcrumbs: <Breadcrumbs />,
    actions: <Actions />,
    divider: true,
  },
  argTypes: {
    breadcrumbs: { control: false },
    actions: { control: false },
    headingLevel: { control: "inline-radio", options: [1, 2, 3] },
  },
} satisfies Meta<typeof PageHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { level: 1, name: "Monthly summary" })).toBeVisible();
    await expect(canvas.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "New report" })).toBeVisible();
  },
};

export const TitleOnly: Story = {
  args: { breadcrumbs: undefined, description: undefined, actions: undefined, divider: false },
};

/** In a narrow container the actions wrap below the title. */
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 320, border: "1px dashed var(--color-border-mid)", padding: 12 }}>
        <Story />
      </div>
    ),
  ],
  args: {
    title: "A rather long page title that needs to wrap onto several lines",
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const heading = canvas.getByRole("heading", { level: 1 });
    const action = canvas.getByRole("button", { name: "Export" });
    await expect(action.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      heading.getBoundingClientRect().bottom
    );
    const root = heading.closest("div")!.parentElement!.parentElement!;
    await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
  },
};

/** Unbroken strings wrap instead of overflowing. */
export const LongWords: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 300 }}>
        <Story />
      </div>
    ),
  ],
  args: {
    title: "configuration-export-2026-12-17T10:42:00Z-final-version",
    description: "https://example.com/a/very/long/path/without/any/natural/break/points/at/all",
    actions: undefined,
  },
};

/** Inside a section, use a lower heading level. */
export const SectionHeading: Story = {
  args: { headingLevel: 2, breadcrumbs: undefined, title: "Members", description: undefined },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("heading", { level: 2, name: "Members" })
    ).toBeVisible();
  },
};

/** Dark theme (axe checks contrast here too). */
export const DarkTheme: Story = {
  globals: { theme: "dark" },
  play: async () => {
    await expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  },
};
