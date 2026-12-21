import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import StorageInput from "./Storage";

const pixel =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

const meta = {
  title: "Atoms/Inputs/Normal/StorageInput",
  component: StorageInput,
  args: {
    label: "Avatar",
    onUpload: fn(),
    onPreview: fn(),
    onClickShowFileSelect: fn(),
  },
  argTypes: {
    label: { control: "text" },
    file: { control: "object", description: "TypeFile { _id, name, url, content: { type, size } }" },
    description: { control: "text" },
    errorMessage: { control: "text" },
    dropzoneContainerProps: { control: "object" },
  },
  decorators: [(Story) => <div style={{ width: 360 }}><Story /></div>],
} satisfies Meta<typeof StorageInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText("Upload one image or pick an image from library"));
    await expect(args.onClickShowFileSelect).toHaveBeenCalledTimes(1);
    // Keyboard operable dropzone.
    const zone = canvas.getByRole("button", { name: "Upload one image or pick an image from library" });
    zone.focus();
    await userEvent.keyboard("{Enter}");
    await expect(args.onClickShowFileSelect).toHaveBeenCalledTimes(2);
    // Upload through the hidden dropzone <input type="file">
    const input = canvasElement.querySelector('input[type="file"]') as HTMLInputElement;
    await expect(input).toHaveAccessibleName("Avatar");
    const file = new File(["hello"], "hello.png", { type: "image/png" });
    await userEvent.upload(input, file);
    await waitFor(() => expect(args.onUpload).toHaveBeenCalledWith(file));
  },
};

export const WithFile: Story = {
  args: {
    file: {
      _id: "1",
      name: "pixel.png",
      url: pixel,
      content: { type: "image/png", size: 68 },
    },
  },
  play: async ({ canvasElement, args }) => {
    const img = await within(canvasElement).findByRole("img");
    await userEvent.click(img);
    await expect(args.onPreview).toHaveBeenCalledTimes(1);
    await expect(args.onClickShowFileSelect).not.toHaveBeenCalled();
  },
};

export const WithFileAndDelete: Story = {
  args: {
    file: { _id: "1", name: "pixel.png", url: pixel, content: { type: "image/png", size: 68 } },
    onDelete: fn(),
  },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Remove file" }));
    await expect(args.onDelete).toHaveBeenCalledTimes(1);
  },
};

export const WithDescription: Story = {
  args: { description: "PNG or JPG, up to 2 MB." },
};

export const WithError: Story = {
  args: { errorMessage: "File is too large" },
};
