import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import Image from "./Image";
import Lightbox, { TypeLightboxImage } from "./Lightbox";

/** An inline SVG picture (no network). */
const picture = (hue: number, text: string, w = 800, h = 500) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
      `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
      `<stop offset="0" stop-color="hsl(${hue},70%,55%)"/><stop offset="1" stop-color="hsl(${hue + 50},70%,35%)"/>` +
      `</linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/>` +
      `<circle cx="${w * 0.72}" cy="${h * 0.3}" r="${h * 0.12}" fill="rgba(255,255,255,.75)"/>` +
      `<path d="M0 ${h} L${w * 0.35} ${h * 0.45} L${w * 0.6} ${h * 0.75} L${w * 0.8} ${h * 0.55} L${w} ${h} Z" fill="rgba(0,0,0,.35)"/>` +
      `<text x="32" y="${h - 32}" font-family="sans-serif" font-size="36" fill="#fff">${text}</text></svg>`
  )}`;

const gallery: TypeLightboxImage[] = [
  {
    src: picture(200, "Lake"),
    alt: "A blue lake below a mountain ridge",
    caption: "Morning at the lake",
  },
  {
    src: picture(20, "Desert"),
    alt: "Orange dunes under a pale sun",
    caption: "Dunes in the late afternoon",
  },
  { src: picture(120, "Forest"), alt: "Green hills covered with trees" },
  { src: picture(280, "Dusk"), alt: "Purple sky over a valley", caption: "Dusk" },
];

const broken = "data:image/png;base64,broken";

const meta = {
  title: "Atoms/Image",
  component: Image,
  args: {
    src: gallery[0].src,
    alt: gallery[0].alt,
    aspectRatio: "16 / 9",
    fit: "cover",
    rounded: "md",
    lazy: false,
    width: 360,
  },
  argTypes: {
    fit: { control: "inline-radio", options: ["cover", "contain"] },
    rounded: { control: "inline-radio", options: ["none", "sm", "md", "lg", "full"] },
    fallback: { control: false },
    caption: { control: "text" },
    images: { control: false },
  },
} satisfies Meta<typeof Image>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const img = within(canvasElement).getByRole("img", { name: gallery[0].alt });
    await waitFor(() => expect(img).toHaveStyle({ opacity: "1" }));
    // The box keeps its 16:9 shape.
    const box = img.parentElement!.getBoundingClientRect();
    await expect(Math.round((box.width / box.height) * 100) / 100).toBeCloseTo(16 / 9, 1);
  },
};

export const Contain: Story = {
  args: {
    fit: "contain",
    aspectRatio: 1,
    src: picture(160, "Wide", 900, 300),
    alt: "A wide banner",
  },
};

export const Rounded: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
      {(["none", "sm", "md", "lg", "full"] as const).map((r) => (
        <Image key={r} {...args} rounded={r} width={96} aspectRatio={1} alt={`Rounded ${r}`} />
      ))}
    </div>
  ),
};

export const WithCaption: Story = {
  args: { caption: "Morning at the lake, seen from the northern shore." },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("figcaption")).toHaveTextContent(
      "Morning at the lake"
    );
  },
};

export const LoadError: Story = {
  args: { src: broken, alt: "Picture that failed to load" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvasElement.querySelector("img")).toBeNull());
    await expect(canvas.getByRole("img", { name: "Picture that failed to load" })).toBeVisible();
  },
};

export const CustomFallback: Story = {
  args: { src: broken, alt: "", fallback: "Preview unavailable" },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByText("Preview unavailable")).toBeVisible();
  },
};

/** Decorative images take an empty alt and are skipped by screen readers. */
export const Decorative: Story = {
  args: { alt: "" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole("img")).toBeNull();
  },
};

/** Without an aspect ratio the box follows the image's own proportions. */
export const NaturalSize: Story = {
  args: {
    aspectRatio: undefined,
    src: picture(40, "Tall", 300, 450),
    alt: "A tall picture",
    width: 200,
  },
};

export const Zoomable: Story = {
  args: { zoomable: true, caption: "Morning at the lake" },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("button", {
      name: `View larger: ${gallery[0].alt}`,
    });
    await userEvent.click(trigger);
    const dialog = await screen.findByRole("dialog", { name: "Image viewer" });
    await expect(within(dialog).getByRole("img", { name: gallery[0].alt })).toBeVisible();
    await expect(within(dialog).queryByRole("button", { name: "Next image" })).toBeNull();
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(trigger).toHaveFocus();

    // The close button works too.
    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};

/** A grid of thumbnails opening one gallery viewer. */
export const Gallery: Story = {
  render: () => (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
        gap: 8,
        maxWidth: 640,
      }}
    >
      {gallery.map((img, i) => (
        <Image
          key={img.src}
          src={img.src}
          alt={img.alt}
          aspectRatio={1}
          zoomable
          images={gallery}
          index={i}
          lazy={false}
        />
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: `View larger: ${gallery[1].alt}` })
    );
    const dialog = await screen.findByRole("dialog", { name: "Image viewer" });
    await expect(within(dialog).getByText("2 of 4")).toBeVisible();
    await expect(dialog).toHaveAccessibleDescription("Dunes in the late afternoon");
    await userEvent.click(within(dialog).getByRole("button", { name: "Next image" }));
    await expect(within(dialog).getByRole("img", { name: gallery[2].alt })).toBeVisible();
    await userEvent.keyboard("{ArrowRight}");
    await expect(within(dialog).getByText("4 of 4")).toBeVisible();
    // The last image: Next is disabled (no loop).
    await expect(within(dialog).getByRole("button", { name: "Next image" })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    await userEvent.keyboard("{Home}");
    await expect(within(dialog).getByText("1 of 4")).toBeVisible();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(within(dialog).getByText("1 of 4")).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};

/** The viewer on its own, controlled by the caller, wrapping around. */
export const LightboxControlled: Story = {
  render: () => {
    const Demo = () => {
      const [open, setOpen] = useState(false);
      const [index, setIndex] = useState(0);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open viewer
          </button>
          <Lightbox
            images={gallery}
            open={open}
            index={index}
            onIndexChange={setIndex}
            onClose={() => setOpen(false)}
            loop
            label="Photo viewer"
          />
        </>
      );
    };
    return <Demo />;
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Open viewer" }));
    const dialog = await screen.findByRole("dialog", { name: "Photo viewer" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Previous image" }));
    await expect(within(dialog).getByText("4 of 4")).toBeVisible();
    // Tab stays inside the dialog.
    for (let i = 0; i < 5; i++) {
      await userEvent.tab();
      await expect(dialog.contains(document.activeElement)).toBe(true);
    }
    await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};

export const NarrowContainer: Story = {
  args: {
    width: undefined,
    caption:
      "A very long caption that keeps going and going so that it has to wrap onto several lines inside a narrow container without overflowing it.",
  },
  decorators: [
    (Story) => (
      <div style={{ width: 180 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const figure = canvasElement.querySelector("figure")!;
    await expect(figure.getBoundingClientRect().width).toBeLessThanOrEqual(181);
    await expect(figure.scrollWidth).toBeLessThanOrEqual(figure.clientWidth + 1);
  },
};

export const DarkTheme: Story = {
  globals: { theme: "dark" },
  args: { zoomable: true, caption: "Caption in the dark theme" },
};

export const RTL: Story = {
  globals: { direction: "rtl" },
  render: () => (
    <div style={{ display: "flex", gap: 8 }}>
      {gallery.slice(0, 3).map((img, i) => (
        <Image
          key={img.src}
          src={img.src}
          alt={img.alt}
          aspectRatio={1}
          width={120}
          zoomable
          images={gallery}
          index={i}
          lazy={false}
        />
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: `View larger: ${gallery[0].alt}` })
    );
    const dialog = await screen.findByRole("dialog");
    // ArrowLeft moves forward in right-to-left layouts.
    dialog.focus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(within(dialog).getByText("2 of 4")).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};
