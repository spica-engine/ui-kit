import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useRef, useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import FileDropzone, { TypeDropzoneFile, TypeFileDropzone } from "./FileDropzone";
import {
  describeAccept,
  formatBytes,
  matchesAccept,
  splitForEllipsis,
  validateFiles,
} from "./fileRules";

const MB = 1024 * 1024;
const onFilesChange = fn();
const onReject = fn();

const makeFile = (name: string, type: string, size = 1200) =>
  new File([new Uint8Array(size)], name, { type });

// 1×1 transparent PNG, so the thumbnail really decodes.
const PNG_BYTES = Uint8Array.from(
  atob(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
  ),
  (c) => c.charCodeAt(0)
);
const makeImage = (name: string) => new File([PNG_BYTES], name, { type: "image/png" });

/** Fires a native drag event carrying a real DataTransfer with `files` (types include "Files"). */
const drag = (target: Element, type: "dragenter" | "drop", ...files: File[]) => {
  const dataTransfer = new DataTransfer();
  files.forEach((f) => dataTransfer.items.add(f));
  target.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer }));
};

const fileInput = (canvasElement: HTMLElement) =>
  canvasElement.querySelector<HTMLInputElement>('input[type="file"]')!;

const Controlled = (args: TypeFileDropzone) => {
  const [files, setFiles] = useState<TypeDropzoneFile[]>(args.files ?? []);
  return (
    <FileDropzone
      {...args}
      files={files}
      onFilesChange={(next) => {
        setFiles(next);
        onFilesChange(next);
      }}
    />
  );
};

const meta = {
  title: "Molecules/FileDropzone",
  component: FileDropzone,
  args: {
    accept: "image/png,image/jpeg,.pdf",
    maxSize: 5 * MB,
    maxFiles: 3,
    onReject,
  },
  render: (args) => <Controlled {...args} />,
  decorators: [
    (Story) => (
      <div style={{ width: 420, maxWidth: "100%" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FileDropzone>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    onFilesChange.mockClear();
    const canvas = within(canvasElement);
    const zone = canvas.getByRole("button", { name: "Drag files here or click to browse" });
    await expect(zone).toHaveAccessibleDescription("PNG, JPG, PDF · up to 5 MB · max 3 files");

    await userEvent.upload(fileInput(canvasElement), [
      makeFile("report.pdf", "application/pdf", 2048),
      makeImage("photo.png"),
    ]);
    const list = canvas.getByRole("list", { name: "Files" });
    await expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    await expect(within(list).getByText("2 KB")).toBeVisible();
    await expect(canvas.getByRole("status")).toHaveTextContent("Added 2 files.");
    // Image files get a thumbnail from an object URL.
    const thumb = list.querySelector("img")!;
    await expect(thumb.getAttribute("src")).toMatch(/^blob:/);
    await expect(
      onFilesChange.mock.lastCall?.[0].map((f: TypeDropzoneFile) => f.file.name)
    ).toEqual(["report.pdf", "photo.png"]);

    // Removing a file moves focus to the next remove button.
    await userEvent.click(canvas.getByRole("button", { name: "Remove report.pdf" }));
    await expect(within(list).getAllByRole("listitem")).toHaveLength(1);
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "Remove photo.png" })).toHaveFocus()
    );
    await expect(canvas.getByRole("status")).toHaveTextContent("Removed report.pdf.");
  },
};

/** Files that are too large, of the wrong type or over the limit are listed with the reason. */
export const Rejections: Story = {
  play: async ({ canvasElement }) => {
    onReject.mockClear();
    const canvas = within(canvasElement);
    await userEvent.upload(fileInput(canvasElement), [
      makeFile("huge-scan.png", "image/png", 6 * MB),
    ]);
    const rejected = canvas.getByRole("list", { name: "Files not added" });
    await expect(rejected).toHaveTextContent("File is larger than 5 MB");
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "huge-scan.png was not added: File is larger than 5 MB."
    );

    // The type check also covers dropped files (the input's accept filter does not apply there).
    const zone = canvasElement.querySelector<HTMLElement>("[data-drop-target]")!;
    drag(zone, "drop", makeFile("notes.txt", "text/plain"));
    await waitFor(() =>
      expect(canvas.getByRole("list", { name: "Files not added" })).toHaveTextContent(
        "Only PNG, JPG, PDF allowed"
      )
    );

    await userEvent.upload(fileInput(canvasElement), [
      makeFile("a.pdf", "application/pdf"),
      makeFile("b.pdf", "application/pdf"),
      makeFile("c.pdf", "application/pdf"),
      makeFile("d.pdf", "application/pdf"),
    ]);
    await expect(
      within(canvas.getByRole("list", { name: "Files" })).getAllByRole("listitem")
    ).toHaveLength(3);
    await expect(canvas.getByRole("list", { name: "Files not added" })).toHaveTextContent(
      "You can add up to 3 files"
    );
    await expect(onReject).toHaveBeenCalledTimes(3);
  },
};

/** Dragging files over the area highlights it. */
export const DragOver: Story = {
  play: async ({ canvasElement }) => {
    const zone = canvasElement.querySelector<HTMLElement>("[data-drop-target]")!;
    drag(zone, "dragenter", makeFile("invoice.pdf", "application/pdf"));
    await waitFor(() => expect(zone).toHaveAttribute("data-drag-active"));
    await expect(within(zone).getByRole("button")).toHaveTextContent("Drop to add files");
    drag(zone, "drop", makeFile("invoice.pdf", "application/pdf"));
    await waitFor(() => expect(zone).not.toHaveAttribute("data-drag-active"));
    await expect(within(canvasElement).getByText("invoice.pdf")).toBeVisible();
  },
};

/** Enter and Space on the button open the file dialog; so does a click anywhere in the area. */
export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    const input = fileInput(canvasElement);
    const opened = fn();
    const stop = (e: Event) => {
      e.preventDefault(); // keep the real dialog closed
      opened();
    };
    input.addEventListener("click", stop);
    await userEvent.tab();
    await expect(
      within(canvasElement).getByRole("button", { name: /Drag files here/ })
    ).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    await expect(opened).toHaveBeenCalledTimes(2);
    await userEvent.click(within(canvasElement).getByText(/max 3 files/));
    await expect(opened).toHaveBeenCalledTimes(3);
    input.removeEventListener("click", stop);
  },
};

/** Upload state is driven by the parent through `files`. */
export const UploadStates: Story = {
  args: {
    files: [
      {
        id: "1",
        file: makeFile("quarterly-numbers.csv", "text/csv", 340 * 1024),
        status: "uploading",
        progress: 42,
      },
      { id: "2", file: makeImage("team-photo.png"), status: "done" },
      {
        id: "3",
        file: makeFile("contract-final.pdf", "application/pdf", 3 * MB),
        status: "error",
        error: "Connection lost",
      },
      { id: "4", file: makeFile("archive.pdf", "application/pdf", 12000), status: "uploading" },
    ],
    maxFiles: 6,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bar = canvas.getByRole("progressbar", { name: "Uploading quarterly-numbers.csv" });
    await expect(bar).toHaveAttribute("aria-valuenow", "42");
    await expect(canvas.getByText("Uploading 42%")).toBeVisible();
    await expect(canvas.getByText("Uploaded")).toBeVisible();
    await expect(canvas.getByText("Connection lost")).toBeVisible();
    await expect(canvas.getByText("340 KB")).toBeVisible();
  },
};

/** A parent that "uploads" new files with a timer (demo). */
const SimulatedUpload = (args: TypeFileDropzone) => {
  const [files, setFiles] = useState<TypeDropzoneFile[]>([]);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearInterval(t)), []);
  const start = (added: TypeDropzoneFile[]) => {
    for (const item of added) {
      const timer = window.setInterval(() => {
        setFiles((list) =>
          list.map((f) => {
            if (f.id !== item.id) return f;
            const progress = Math.min(100, (f.progress ?? 0) + 20);
            if (progress >= 100) window.clearInterval(timer);
            return { ...f, progress, status: progress >= 100 ? "done" : "uploading" };
          })
        );
      }, 300);
      timers.current.push(timer);
    }
  };
  return (
    <FileDropzone
      {...args}
      files={files}
      onFilesChange={setFiles}
      onFilesAdded={(added) => {
        setFiles((list) =>
          list.map((f) =>
            added.some((a) => a.id === f.id) ? { ...f, status: "uploading", progress: 0 } : f
          )
        );
        start(added);
      }}
    />
  );
};

export const Simulated: Story = {
  render: (args) => <SimulatedUpload {...args} />,
  play: async ({ canvasElement }) => {
    await userEvent.upload(fileInput(canvasElement), [makeFile("data.pdf", "application/pdf")]);
    await waitFor(() => expect(within(canvasElement).getByText("Uploaded")).toBeVisible(), {
      timeout: 4000,
    });
  },
};

/** Long names are cut in the middle; the full name is in the title. */
export const LongNames: Story = {
  args: {
    files: [
      {
        id: "1",
        file: makeFile(
          "a-very-long-file-name-that-would-never-fit-on-a-single-row-2026-final-v3.pdf",
          "application/pdf"
        ),
      },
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
    const name = canvasElement.querySelector<HTMLElement>("[title^='a-very-long']")!;
    await expect(name).toHaveAttribute(
      "title",
      "a-very-long-file-name-that-would-never-fit-on-a-single-row-2026-final-v3.pdf"
    );
    await expect(name).toHaveTextContent("final-v3.pdf");
    const head = name.firstElementChild as HTMLElement;
    await expect(head.scrollWidth).toBeGreaterThan(head.clientWidth);
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(canvasElement.clientWidth);
  },
};

export const SingleFile: Story = {
  args: {
    multiple: false,
    accept: "image/*",
    label: "Drop an image or click to browse",
    maxFiles: undefined,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.upload(fileInput(canvasElement), makeImage("first.png"));
    await userEvent.upload(fileInput(canvasElement), makeImage("second.png"));
    const items = within(canvas.getByRole("list", { name: "Files" })).getAllByRole("listitem");
    // A new file replaces the old one.
    await expect(items).toHaveLength(1);
    await expect(items[0]).toHaveTextContent("second.png");
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    const zone = within(canvasElement).getByRole("button", { name: /Drag files here/ });
    await expect(zone).toBeDisabled();
    await expect(fileInput(canvasElement)).toBeDisabled();
  },
};

export const DarkTheme: Story = { ...UploadStates, globals: { theme: "dark" }, play: undefined };

export const Compact: Story = { ...UploadStates, globals: { density: "compact" }, play: undefined };

export const RTL: Story = {
  ...UploadStates,
  globals: { direction: "rtl" },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", { name: "Remove team-photo.png" })
    ).toBeVisible();
  },
};

/** Unit checks of the helpers. */
export const HelperCases: Story = {
  play: async () => {
    await expect(formatBytes(0)).toBe("0 B");
    await expect(formatBytes(512)).toBe("512 B");
    await expect(formatBytes(1536)).toBe("1.5 KB");
    await expect(formatBytes(5 * MB)).toBe("5 MB");
    await expect(formatBytes(12.4 * MB)).toBe("12 MB");
    await expect(describeAccept("image/png, image/jpeg,.jpg")).toBe("PNG, JPG");
    await expect(describeAccept("image/*,.pdf")).toBe("images, PDF");
    await expect(matchesAccept(makeFile("a.PNG", ""), ".png")).toBe(true);
    await expect(matchesAccept(makeFile("a.gif", "image/gif"), "image/*")).toBe(true);
    await expect(matchesAccept(makeFile("a.txt", "text/plain"), "image/*,.pdf")).toBe(false);
    await expect(matchesAccept(makeFile("a.txt", "text/plain"), undefined)).toBe(true);
    const { accepted, rejected } = validateFiles(
      [
        makeFile("a.pdf", "application/pdf"),
        makeFile("b.pdf", "application/pdf", 10),
        makeFile("c.exe", ""),
      ],
      { accept: ".pdf", maxSize: 5000, maxFiles: 2, existing: 1 }
    );
    await expect(accepted.map((f) => f.name)).toEqual(["a.pdf"]);
    await expect(rejected.map((r) => r.message)).toEqual([
      "You can add up to 2 files",
      "Only PDF allowed",
    ]);
    await expect(splitForEllipsis("short.pdf")).toEqual(["short.pdf", ""]);
    await expect(splitForEllipsis("a-much-longer-name.pdf")).toEqual([
      "a-much-longer-",
      "name.pdf",
    ]);
  },
};
