import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import Alert from "./Alert";
import Button from "../../atoms/button/Button";

const tones = ["info", "success", "warning", "danger"] as const;

const meta = {
  title: "Molecules/Alert",
  component: Alert,
  args: {
    tone: "info",
    variant: "soft",
    title: "New version available",
    children: "Reload the page to get the latest features and fixes.",
  },
  argTypes: {
    tone: { control: "inline-radio", options: tones },
    variant: { control: "inline-radio", options: ["soft", "outline"] },
    icon: { control: "text" },
    actions: { control: false },
  },
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("New version available")).toBeVisible();
    // Static content: no live region role.
    await expect(canvas.queryByRole("alert")).toBeNull();
    await expect(canvas.queryByRole("status")).toBeNull();
  },
};

/** Every tone in both variants (checked for contrast). */
export const Tones: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: 10, maxWidth: 520 }}>
      {(["soft", "outline"] as const).flatMap((variant) =>
        tones.map((tone) => (
          <Alert key={`${variant}-${tone}`} {...args} tone={tone} variant={variant} title={`${tone} (${variant})`}>
            Something worth knowing about the current page.
          </Alert>
        ))
      )}
    </div>
  ),
};

export const WithActions: Story = {
  args: {
    tone: "warning",
    title: "Your trial ends in 3 days",
    children: "Add a payment method to keep your workspace active.",
    actions: (
      <>
        <Button>Add payment method</Button>
        <Button variant="text" color="default">Remind me later</Button>
      </>
    ),
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", { name: "Add payment method" })
    ).toBeVisible();
  },
};

const DismissibleDemo = () => {
  const [open, setOpen] = useState(true);
  return open ? (
    <Alert tone="success" title="Changes saved" onDismiss={() => setOpen(false)}>
      Your settings were updated.
    </Alert>
  ) : (
    <p>Dismissed</p>
  );
};

export const Dismissible: Story = {
  render: () => <DismissibleDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const close = canvas.getByRole("button", { name: "Dismiss" });
    close.focus();
    await expect(close).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(await canvas.findByText("Dismissed")).toBeVisible();
  },
};

export const DismissCallback: Story = {
  args: { onDismiss: fn(), dismissLabel: "Close message" },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Close message" }));
    await expect(args.onDismiss).toHaveBeenCalledTimes(1);
  },
};

/** `live` danger/warning alerts use role="alert"; info/success use role="status". */
export const Live: Story = {
  render: () => (
    <div style={{ display: "grid", gap: 10 }}>
      <Alert tone="danger" live title="Upload failed">
        The file is larger than the 10 MB limit.
      </Alert>
      <Alert tone="success" live>
        Upload complete.
      </Alert>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("alert")).toHaveTextContent("Upload failed");
    await expect(canvas.getByRole("status")).toHaveTextContent("Upload complete.");
  },
};

export const WithoutTitle: Story = {
  args: { title: undefined, tone: "info", children: "Changes are saved automatically." },
};

export const NoIcon: Story = { args: { icon: null } };

/** Long words and long text wrap inside a narrow container. */
export const LongContent: Story = {
  args: {
    tone: "danger",
    title: "Request failed with an unexpectedly long error title that needs to wrap",
    children:
      "Could not reach https://example.com/a/very/long/path/that/does/not/contain/any/spaces/at/all/and/keeps/going. Check your network connection and try again.",
    onDismiss: fn(),
  },
  decorators: [
    (Story) => (
      <div data-testid="frame" style={{ width: 280 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const frame = within(canvasElement).getByTestId("frame");
    await expect(frame.scrollWidth).toBeLessThanOrEqual(frame.clientWidth);
  },
};
