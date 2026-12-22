import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";
import Avatar, { AvatarGroup } from "./Avatar";

// A tiny inline picture so stories never depend on the network.
const photo =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#8aa4c8"/><circle cx="20" cy="16" r="7" fill="#f1d3b8"/><rect x="9" y="26" width="22" height="14" rx="7" fill="#3b4a66"/></svg>'
  );

const names = [
  "Ada Lovelace",
  "Grace Hopper",
  "Alan Turing",
  "Katherine Johnson",
  "Linus Torvalds",
  "Margaret Hamilton",
  "Tim Berners-Lee",
];

const meta = {
  title: "Atoms/Avatar",
  component: Avatar,
  args: { name: "Ada Lovelace", size: "md", shape: "circle" },
  argTypes: {
    size: { control: "inline-radio", options: ["xs", "sm", "md", "lg"] },
    shape: { control: "inline-radio", options: ["circle", "rounded"] },
    status: {
      control: "select",
      options: [undefined, "neutral", "accent", "success", "warning", "danger", "info"],
    },
  },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const avatar = within(canvasElement).getByRole("img", { name: "Ada Lovelace" });
    await expect(avatar).toHaveTextContent("AL");
  },
};

export const WithImage: Story = {
  args: { src: photo },
  play: async ({ canvasElement }) => {
    const avatar = within(canvasElement).getByRole("img", { name: "Ada Lovelace" });
    await expect(avatar.querySelector("img")).not.toBeNull();
  },
};

/** A broken image falls back to the initials. */
export const BrokenImage: Story = {
  args: { src: "data:image/png;base64,broken", name: "Grace Hopper" },
  play: async ({ canvasElement }) => {
    const avatar = within(canvasElement).getByRole("img", { name: "Grace Hopper" });
    await waitFor(() => expect(avatar).toHaveTextContent("GH"));
    await expect(avatar.querySelector("img")).toBeNull();
  },
};

/** No name: a generic person icon; with `alt` it still has an accessible name. */
export const NoName: Story = {
  args: { name: undefined, alt: "Guest user" },
  play: async ({ canvasElement }) => {
    const avatar = within(canvasElement).getByRole("img", { name: "Guest user" });
    await expect(avatar.querySelector("svg")).not.toBeNull();
  },
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
      {(["xs", "sm", "md", "lg"] as const).map((size) => (
        <Avatar key={size} {...args} size={size} />
      ))}
      {(["xs", "sm", "md", "lg"] as const).map((size) => (
        <Avatar key={`r-${size}`} {...args} size={size} shape="rounded" name="Grace Hopper" />
      ))}
    </div>
  ),
};

/** Initials colours are derived from the name (checked for contrast). */
export const Colors: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {[...names, "Edsger Dijkstra", "Barbara Liskov", "jane.doe@example.com", "Émile Zola"].map(
        (name) => (
          <Avatar key={name} {...args} name={name} />
        )
      )}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("img", { name: "jane.doe@example.com" })).toHaveTextContent("JD");
    await expect(canvas.getByRole("img", { name: "Émile Zola" })).toHaveTextContent("ÉZ");
  },
};

/** The status is part of the accessible name. */
export const WithStatus: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
      <Avatar {...args} status="success" statusLabel="Online" />
      <Avatar {...args} name="Alan Turing" src={photo} status="warning" statusLabel="Away" size="lg" />
      <Avatar {...args} name="Grace Hopper" shape="rounded" status="neutral" statusLabel="Offline" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("img", { name: "Ada Lovelace, Online" })
    ).toBeVisible();
  },
};

export const Group: Story = {
  render: () => (
    <AvatarGroup max={4} aria-label="Team members">
      {names.map((name, i) => (
        <Avatar key={name} name={name} src={i === 1 ? photo : undefined} />
      ))}
    </AvatarGroup>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole("group", { name: "Team members" });
    // 4 visible avatars + the "+3" bubble.
    await expect(within(group).getAllByRole("img")).toHaveLength(5);
    await expect(canvas.getByRole("img", { name: "3 more" })).toHaveTextContent("+3");
  },
};

export const GroupSizes: Story = {
  render: () => (
    <div style={{ display: "grid", gap: 12 }}>
      {(["xs", "sm", "md", "lg"] as const).map((size) => (
        <AvatarGroup key={size} size={size} max={3} shape={size === "lg" ? "rounded" : "circle"}>
          {names.map((name) => (
            <Avatar key={name} name={name} />
          ))}
        </AvatarGroup>
      ))}
    </div>
  ),
};

/** A custom "+N" label, e.g. for localisation. */
export const GroupCustomMoreLabel: Story = {
  render: () => (
    <AvatarGroup max={2} moreLabel={(n) => `and ${n} others`}>
      {names.slice(0, 5).map((name) => (
        <Avatar key={name} name={name} />
      ))}
    </AvatarGroup>
  ),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("img", { name: "and 3 others" })).toBeVisible();
  },
};
