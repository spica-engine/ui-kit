import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import StorageMinimizedInput from "./StorageMinimized";
import type { TypeFile } from "../../../../../utils/interface";

const sampleFile: TypeFile = {
  _id: "1",
  name: "invoice-2026.pdf",
  url: "https://example.com/invoice-2026.pdf",
  content: { type: "application/pdf", size: 12345 },
};

const meta = {
  title: "Atoms/Inputs/Minimized/StorageMinimizedInput",
  component: StorageMinimizedInput,
  args: {
    placeholder: "Click or Drag & Drop",
    onUpload: fn(),
    onClickShowFileSelect: fn(),
    onDelete: fn(),
  },
  argTypes: {
    placeholder: { control: "text" },
    file: { control: "object" },
  },
  decorators: [(Story) => <div style={{ width: 280 }}><Story /></div>],
  // KNOWN BUG: react-dropzone's hidden <input type="file"> has no label (axe "label"), and the
  // delete button (WithFile) is icon-only without aria-label (axe "button-name").
  parameters: { a11y: { test: "todo" } },
} satisfies Meta<typeof StorageMinimizedInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText("Click or Drag & Drop"));
    await expect(args.onClickShowFileSelect).toHaveBeenCalledTimes(1);
  },
};

export const Upload: Story = {
  play: async ({ canvasElement, args }) => {
    const input = canvasElement.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["hello"], "hello.txt", { type: "text/plain" });
    await userEvent.upload(input, file);
    await expect(args.onUpload).toHaveBeenCalledWith(file);
  },
};

export const WithFile: Story = {
  args: { file: sampleFile },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("invoice-2026.pdf")).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button"));
    await expect(args.onDelete).toHaveBeenCalledTimes(1);
  },
};
