import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import Badge, { StatusDot } from "./Badge";

const tones = ["neutral", "accent", "success", "warning", "danger", "info"] as const;

const meta = {
  title: "Atoms/Badge",
  component: Badge,
  args: { children: "Published", tone: "success", appearance: "soft", size: "md" },
  argTypes: {
    tone: { control: "select", options: tones },
    appearance: { control: "inline-radio", options: ["soft", "solid", "outline"] },
    size: { control: "inline-radio", options: ["sm", "md"] },
    icon: { control: "text" },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Every tone in every appearance (also checked for contrast in light and dark). */
export const Tones: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: 10 }}>
      {(["soft", "solid", "outline"] as const).map((appearance) => (
        <div key={appearance} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {tones.map((tone) => (
            <Badge key={tone} {...args} tone={tone} appearance={appearance}>
              {tone}
            </Badge>
          ))}
        </div>
      ))}
    </div>
  ),
};

export const WithDot: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 8 }}>
      <Badge tone="success" dot>Running</Badge>
      <Badge tone="warning" dot>Degraded</Badge>
      <Badge tone="danger" dot>Failed</Badge>
      <Badge tone="neutral" dot>Draft</Badge>
    </div>
  ),
};

/** Monospace badges for codes, e.g. HTTP methods. */
export const Methods: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 6 }}>
      <Badge mono tone="success" size="sm">GET</Badge>
      <Badge mono tone="accent" size="sm">POST</Badge>
      <Badge mono tone="warning" size="sm">PUT</Badge>
      <Badge mono tone="info" size="sm">PATCH</Badge>
      <Badge mono tone="danger" size="sm">DELETE</Badge>
    </div>
  ),
};

export const WithIcon: Story = { args: { icon: "lock", tone: "neutral", children: "Private" } };

/** Long labels end in an ellipsis inside a narrow parent. */
export const Truncated: Story = {
  render: () => (
    <div style={{ width: 120 }}>
      <Badge tone="accent">customer-support-conversations</Badge>
    </div>
  ),
};

export const StatusDots: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
      <StatusDot tone="success" pulse label="API online" />
      <StatusDot tone="warning" label="Replica lagging" />
      <StatusDot tone="danger" label="Worker down" />
      <StatusDot tone="neutral" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("img", { name: "API online" })).toBeVisible();
  },
};
