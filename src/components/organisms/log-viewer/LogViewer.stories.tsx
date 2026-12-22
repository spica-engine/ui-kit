import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import LogViewer, { TypeLogLine } from "./LogViewer";

const base = Date.UTC(2026, 2, 14, 9, 0, 0);
const messages: [TypeLogLine["level"], string][] = [
  ["info", "Job \x1b[1mreports/nightly\x1b[22m started"],
  ["debug", "Loaded 3 environment variables"],
  ["info", "Connected to database \x1b[32mok\x1b[39m"],
  ["warn", "Slow query on table \x1b[33mcustomers\x1b[39m (1204 ms)"],
  ["error", "\x1b[31mTypeError: Cannot read properties of undefined (reading 'id')\x1b[0m"],
  ["info", "Request finished in 1.4 s"],
];

const makeLines = (n: number): TypeLogLine[] =>
  Array.from({ length: n }, (_, i) => {
    const [level, message] = messages[i % messages.length];
    return { id: i, timestamp: base + i * 250, level, message: `${message} #${i}` };
  });

const meta = {
  title: "Organisms/LogViewer",
  component: LogViewer,
  args: { lines: makeLines(60), label: "Server logs", height: 260 },
} satisfies Meta<typeof LogViewer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const log = canvas.getByRole("log", { name: "Server logs" });
    // Follow mode starts at the bottom.
    await waitFor(() => expect(log.scrollTop + log.clientHeight).toBeGreaterThanOrEqual(log.scrollHeight - 2));
    // Turning off "info" hides info lines.
    await userEvent.click(canvas.getByRole("button", { name: /info/ }));
    await expect(canvas.getByRole("button", { name: /info/ })).toHaveAttribute("aria-pressed", "false");
    await expect(within(log).queryByText(/Request finished/)).not.toBeInTheDocument();
    // Filtering highlights the match.
    await userEvent.type(canvas.getByRole("searchbox", { name: "Filter log lines" }), "slow query");
    await waitFor(() => expect(log.querySelectorAll("mark").length).toBeGreaterThan(0));
  },
};

/** 100,000 lines: only the rows in view are in the DOM. */
export const LargeVolume: Story = {
  args: { lines: makeLines(100_000) },
  play: async ({ canvasElement }) => {
    const log = within(canvasElement).getByRole("log");
    await expect(log.querySelectorAll("[style*='top']").length).toBeLessThan(80);
  },
};

const Streaming = () => {
  const [lines, setLines] = useState(makeLines(20));
  useEffect(() => {
    const t = setInterval(() => setLines((l) => [...l, ...makeLines(l.length + 1).slice(l.length)]), 400);
    return () => clearInterval(t);
  }, []);
  return <LogViewer lines={lines} label="Live logs" height={240} />;
};

/** New lines keep arriving; scroll up to pause following, then use "Jump to latest". */
export const LiveStream: Story = {
  render: () => <Streaming />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const log = canvas.getByRole("log", { name: "Live logs" });
    log.scrollTop = 0;
    log.dispatchEvent(new Event("scroll"));
    const jump = await canvas.findByRole("button", { name: /new line|Jump to latest/ });
    await userEvent.click(jump);
    await waitFor(() => expect(canvas.queryByRole("button", { name: /new line|Jump to latest/ })).not.toBeInTheDocument());
  },
};

export const Empty: Story = { args: { lines: [] } };
