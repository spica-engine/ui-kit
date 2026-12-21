import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import CronInput, { TypeCronInput } from "./CronInput";
import { describeCron, nextRuns, parseCron } from "./cron";

// A fixed "now" keeps the next-run list stable: Saturday 14 March 2026, 10:07 local time.
const NOW = new Date(2026, 2, 14, 10, 7);

const Controlled = (args: Partial<TypeCronInput>) => {
  const [value, setValue] = useState(args.value ?? "");
  return <CronInput {...args} value={value} onChange={setValue} now={NOW} />;
};

const meta = {
  title: "Molecules/CronInput",
  component: CronInput,
  args: { value: "*/5 * * * *", onChange: fn(), timeZoneLabel: "Local time" },
  render: (args) => <Controlled {...args} />,
  decorators: [
    (Story) => (
      <div style={{ width: 420 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CronInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Every 5 minutes")).toBeVisible();
    const runs = within(canvas.getByRole("list", { name: "Next runs" })).getAllByRole("listitem");
    await expect(runs[0].querySelector("time")).toHaveAttribute(
      "dateTime",
      new Date(2026, 2, 14, 10, 10).toISOString()
    );
    // A preset replaces the expression.
    await userEvent.click(canvas.getByRole("button", { name: "Weekdays 09:00" }));
    await expect(canvas.getByRole("textbox", { name: "Schedule" })).toHaveValue("0 9 * * 1-5");
    await expect(canvas.getByText("At 09:00 on Monday to Friday")).toBeVisible();
  },
};

/** The bug from the QA run: plain English is rejected with a clear message. */
export const Invalid: Story = {
  args: { value: "every 5 minutes" },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole("textbox", { name: "Schedule" });
    await expect(input).toBeInvalid();
    await expect(within(canvasElement).getByRole("alert")).toHaveTextContent(
      "Expected 5 fields (minute hour day month weekday), got 3"
    );
  },
};

export const OutOfRange: Story = {
  args: { value: "0 25 * * *" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("alert")).toHaveTextContent(
      "hour must be between 0 and 23"
    );
  },
};

export const NeverRuns: Story = { args: { value: "0 0 30 2 *" } };

export const Monthly: Story = { args: { value: "30 6 1,15 * *" } };

/** Unit checks of the parser (run as part of the story test). */
export const ParserCases: Story = {
  args: { value: "@daily" },
  play: async () => {
    const cases: [string, string][] = [
      ["* * * * *", "Every minute"],
      ["0 * * * *", "Every hour"],
      ["15 * * * *", "Every hour at minute 15"],
      ["0 */6 * * *", "Every 6 hours at minute 0"],
      ["0 0 * * 0", "At 00:00 on Sunday"],
      ["0 9 * * MON-FRI", "At 09:00 on Monday to Friday"],
      ["0 0 1 JAN *", "At 00:00 on the 1st day of the month in January"],
      ["@hourly", "Every hour"],
    ];
    for (const [expr, text] of cases) await expect(describeCron(parseCron(expr))).toBe(text);
    // Day-of-week 7 is Sunday too.
    await expect([...parseCron("0 0 * * 7").weekdays]).toEqual([0]);
    // Next runs honour month boundaries.
    const runs = nextRuns(parseCron("0 0 1 * *"), 2, new Date(2026, 0, 31, 12, 0));
    await expect(runs.map((d) => [d.getMonth(), d.getDate()])).toEqual([
      [1, 1],
      [2, 1],
    ]);
  },
};
