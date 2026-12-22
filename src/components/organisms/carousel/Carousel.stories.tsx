import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import Carousel from "./Carousel";

const onSlideChange = fn();

const titles = [
  "Getting started",
  "Invite your team",
  "Organise your work",
  "Share a link",
  "Track progress",
  "Celebrate",
];

const Card = ({ n, title, long = false }: { n: number; title: string; long?: boolean }) => (
  <div
    style={{
      boxSizing: "border-box",
      height: 160,
      padding: 16,
      borderRadius: "var(--radius-md)",
      border: "1px solid var(--color-border)",
      backgroundColor: "var(--color-surface)",
      color: "var(--color-text-primary)",
      fontFamily: "var(--font-sans)",
      overflowWrap: "anywhere",
      overflow: "hidden",
    }}
  >
    <div style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-secondary)" }}>
      Step {n}
    </div>
    <h3 style={{ margin: "4px 0 8px", fontSize: "var(--font-size-lg)" }}>{title}</h3>
    <p
      style={{ margin: 0, fontSize: "var(--font-size-base)", color: "var(--color-text-secondary)" }}
    >
      {long
        ? "This slide has a lot of text that keeps going so it has to wrap within the slide instead of stretching the carousel or the page beyond the width of its container, which would cause horizontal scrolling."
        : "A short description of this step."}
    </p>
  </div>
);

const slides = titles.map((t, i) => <Card key={t} n={i + 1} title={t} />);

const meta = {
  title: "Organisms/Carousel",
  component: Carousel,
  args: {
    "aria-label": "Highlights",
    children: slides,
    slidesPerView: 1,
    loop: false,
    autoplay: false,
    showArrows: true,
    showDots: true,
    onSlideChange,
  },
  argTypes: {
    children: { control: false },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 560 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Carousel>;

export default meta;
type Story = StoryObj<typeof meta>;

const current = (canvas: ReturnType<typeof within>) =>
  canvas
    .getAllByRole("button", { name: /Go to slide/ })
    .find((b: HTMLElement) => b.getAttribute("aria-current") === "true");

export const Default: Story = {
  play: async ({ canvasElement }) => {
    onSlideChange.mockClear();
    const canvas = within(canvasElement);
    const region = canvas.getByRole("region", { name: "Highlights" });
    await expect(region).toHaveAttribute("aria-roledescription", "carousel");
    const slideGroups = canvas.getAllByRole("group");
    await expect(slideGroups).toHaveLength(6);
    await expect(slideGroups[2]).toHaveAccessibleName("3 of 6");
    await expect(slideGroups[2]).toHaveAttribute("aria-roledescription", "slide");

    await expect(canvas.getByRole("button", { name: "Go to slide 1" })).toHaveAttribute(
      "aria-current",
      "true"
    );
    await expect(canvas.getByRole("button", { name: "Previous slide" })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    await userEvent.click(canvas.getByRole("button", { name: "Next slide" }));
    await waitFor(() => expect(current(canvas)).toHaveAccessibleName("Go to slide 2"));
    await expect(onSlideChange).toHaveBeenLastCalledWith(1);

    await userEvent.click(canvas.getByRole("button", { name: "Go to slide 5" }));
    await waitFor(() => expect(current(canvas)).toHaveAccessibleName("Go to slide 5"));

    // Arrow keys on the focused controls move one slide.
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(current(canvas)).toHaveAccessibleName("Go to slide 6"));
    await expect(canvas.getByRole("button", { name: "Next slide" })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    await userEvent.keyboard("{ArrowRight}");
    await expect(current(canvas)).toHaveAccessibleName("Go to slide 6");
  },
};

/** The scrolling track is focusable: Left / Right / Home / End move between slides. */
export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const track = canvasElement.querySelector<HTMLElement>("[aria-live]")!;
    await userEvent.tab();
    await expect(track).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(current(canvas)).toHaveAccessibleName("Go to slide 2"));
    await userEvent.keyboard("{End}");
    await waitFor(() => expect(current(canvas)).toHaveAccessibleName("Go to slide 6"));
    await waitFor(() => expect(track.scrollLeft).toBeGreaterThan(0));
    await userEvent.keyboard("{Home}");
    await waitFor(() => expect(current(canvas)).toHaveAccessibleName("Go to slide 1"));
    await userEvent.keyboard("{ArrowLeft}");
    await expect(current(canvas)).toHaveAccessibleName("Go to slide 1");
  },
};

/** Responsive: 1 slide below 400px, 2 from 400px, 3 from 720px of container width. */
export const SlidesPerView: Story = {
  args: { slidesPerView: { 0: 1, 400: 2, 720: 3 } },
  decorators: [
    (Story) => (
      <div style={{ width: 520 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // 6 slides, 2 visible: 5 start positions.
    await waitFor(() =>
      expect(canvas.getAllByRole("button", { name: /Go to slide/ })).toHaveLength(5)
    );
    const [a, b] = canvas.getAllByRole("group");
    await expect(
      Math.abs(a.getBoundingClientRect().width - b.getBoundingClientRect().width)
    ).toBeLessThan(1);
    await expect(a.getBoundingClientRect().width).toBeLessThan(260);
  },
};

/** A fraction lets the next slide peek in. */
export const Peek: Story = {
  args: { slidesPerView: 1.3, gap: 8 },
};

export const Loop: Story = {
  args: { loop: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const prev = canvas.getByRole("button", { name: "Previous slide" });
    await expect(prev).not.toHaveAttribute("aria-disabled");
    await userEvent.click(prev);
    await waitFor(() => expect(current(canvas)).toHaveAccessibleName("Go to slide 6"));
    await userEvent.click(canvas.getByRole("button", { name: "Next slide" }));
    await waitFor(() => expect(current(canvas)).toHaveAccessibleName("Go to slide 1"));
  },
};

/** Autoplay has a visible pause button and pauses while hovered or focused. */
export const Autoplay: Story = {
  args: { autoplay: 700 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(current(canvas)).toHaveAccessibleName("Go to slide 2"), {
      timeout: 3000,
    });
    const pause = canvas.getByRole("button", { name: "Pause autoplay" });
    await userEvent.click(pause);
    await expect(canvas.getByRole("button", { name: "Start autoplay" })).toHaveFocus();
    const at = current(canvas)?.getAttribute("aria-label");
    await new Promise((r) => setTimeout(r, 1000));
    await expect(current(canvas)).toHaveAccessibleName(at!);
    // While rotating, the slides are not announced; when stopped they are.
    await expect(canvasElement.querySelector("[aria-live]")).toHaveAttribute("aria-live", "polite");
  },
};

export const WithoutDots: Story = {
  args: { showDots: false },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole("button", { name: /Go to slide/ })).toBeNull();
  },
};

export const LongContent: Story = {
  args: {
    children: titles.map((t, i) => (
      <Card key={t} n={i + 1} title={`${t} — with a title that is much longer than usual`} long />
    )),
  },
};

export const NarrowContainer: Story = {
  args: { slidesPerView: { 0: 1, 400: 2 } },
  decorators: [
    (Story) => (
      <div style={{ width: 220 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const region = canvas.getByRole("region");
    await expect(region.getBoundingClientRect().width).toBeLessThanOrEqual(221);
    await expect(canvas.getAllByRole("button", { name: /Go to slide/ })).toHaveLength(6);
  },
};

export const DarkTheme: Story = {
  globals: { theme: "dark" },
  args: { slidesPerView: 2, autoplay: true },
};

/** Right to left: slides run from the right, ArrowLeft moves forward. */
export const RTL: Story = {
  globals: { direction: "rtl" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const track = canvasElement.querySelector<HTMLElement>("[aria-live]")!;
    track.focus();
    await userEvent.keyboard("{ArrowLeft}");
    await waitFor(() => expect(current(canvas)).toHaveAccessibleName("Go to slide 2"));
    await waitFor(() => expect(track.scrollLeft).toBeLessThan(0));
    await userEvent.click(canvas.getByRole("button", { name: "Go to slide 4" }));
    await waitFor(() => expect(current(canvas)).toHaveAccessibleName("Go to slide 4"));
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(current(canvas)).toHaveAccessibleName("Go to slide 3"));
  },
};
