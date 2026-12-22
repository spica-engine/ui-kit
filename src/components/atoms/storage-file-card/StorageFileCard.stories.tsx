import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import StorageFileCard from "./StorageFileCard";
import type { TypeFile } from "@utils/interface";

const makeFile = (name: string, type: string, url = ""): TypeFile => ({
  _id: name,
  name,
  url,
  content: { type, size: 1024 },
});

// 1x1 transparent PNG so the story has no network dependency.
const PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

const meta = {
  title: "Atoms/StorageFileCard",
  component: StorageFileCard,
  args: { file: makeFile("avatar.png", "image/png", PIXEL) },
  argTypes: {
    file: { control: "object", description: "TypeFile: { _id, name, url, content: { type, size } }" },
    renderView: { control: false },
  },
} satisfies Meta<typeof StorageFileCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("avatar.png")).toBeInTheDocument();
    await expect(canvas.getByRole("img", { name: "avatar.png" })).toBeInTheDocument();
  },
};

export const FileTypes: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
      <StorageFileCard {...args} file={makeFile("clip.mp4", "video/mp4")} />
      <StorageFileCard {...args} file={makeFile("report.csv", "text/csv")} />
      <StorageFileCard {...args} file={makeFile("archive.zip", "application/zip")} />
      <StorageFileCard {...args} file={makeFile("unknown.bin", "application/octet-stream")} />
    </div>
  ),
};

export const CustomView: Story = {
  args: {
    file: makeFile("custom.txt", "text/plain"),
    renderView: (file) => <strong>{file.name.split(".").pop()?.toUpperCase()}</strong>,
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("TXT")).toBeInTheDocument();
  },
};
