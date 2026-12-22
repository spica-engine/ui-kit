import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { expect } from "storybook/test";
import { createTheme, getThemeVariables, resetTheme } from "./createTheme";
import { contrastRatio, ensureContrast } from "./colorMath";
import Button from "../components/atoms/button/Button";
import Badge from "../components/atoms/badge/Badge";
import Switch from "../components/atoms/switch/Switch";
import Progress from "../components/atoms/progress/Progress";
import Alert from "../components/molecules/alert/Alert";
import StringInput from "../components/atoms/inputs/normal/string/String";
import SegmentedControl from "../components/atoms/segmented-control/SegmentedControl";

const meta = {
  title: "Theming/Playground",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const Sample = () => {
  const [on, setOn] = useState(true);
  const [name, setName] = useState("Acme");
  const [view, setView] = useState("week");
  return (
    <div style={{ display: "grid", gap: "var(--spacing-12)", maxWidth: 460, alignContent: "start" }}>
      <div style={{ display: "flex", gap: "var(--spacing-7)", flexWrap: "wrap" }}>
        <Button>Primary</Button>
        <Button variant="outlined" color="default">Secondary</Button>
        <Button color="danger">Delete</Button>
      </div>
      <div style={{ display: "flex", gap: "var(--spacing-5)", flexWrap: "wrap" }}>
        <Badge tone="accent">Accent</Badge>
        <Badge tone="success" dot>Live</Badge>
        <Badge tone="danger">Failed</Badge>
        <Badge tone="accent" appearance="solid">Solid</Badge>
      </div>
      <StringInput label="Name" value={name} onChange={setName} />
      <SegmentedControl
        aria-label="Range"
        value={view}
        onChange={setView}
        options={[
          { value: "day", label: "Day" },
          { value: "week", label: "Week" },
          { value: "month", label: "Month" },
        ]}
      />
      <Switch checked={on} onChange={setOn} label="Notifications" />
      <Progress label="Storage" value={64} showLabel showValue />
      <Alert tone="info" title="Heads up">Changes apply to every component that reads the tokens.</Alert>
    </div>
  );
};

/** Pick brand colours and scales; every component follows (they only read CSS variables). */
export const Playground: Story = {
  render: () => {
    const [mode, setMode] = useState<"light" | "dark">("light");
    const [primary, setPrimary] = useState("#0f766e");
    const [danger, setDanger] = useState("#be123c");
    const [success, setSuccess] = useState("#15803d");
    const [radius, setRadius] = useState(6);
    const [spacing, setSpacing] = useState(10);
    const [font, setFont] = useState(14);

    useEffect(() => {
      createTheme({
        palette: { mode },
        light: { primary, danger, success },
        dark: { primary, danger, success },
        borderRadius: { base: radius },
        padding: { base: spacing },
        fontSize: font,
      });
    }, [mode, primary, danger, success, radius, spacing, font]);
    useEffect(() => () => resetTheme(), []);

    const vars = getThemeVariables({ light: { primary }, dark: { primary } }, mode);
    const control = { display: "grid", gap: 4, fontSize: 12, color: "var(--color-text-secondary)" } as const;
    return (
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(220px, 260px) 1fr",
          gap: 32,
          padding: 24,
          alignItems: "start",
          minHeight: "100vh",
          boxSizing: "border-box",
          background: "var(--color-bg)",
          color: "var(--color-text-primary)",
          fontFamily: "var(--font-sans)",
        }}
      >
        <div style={{ display: "grid", gap: 14, alignContent: "start" }}>
          <label style={control}>
            Mode
            <select value={mode} onChange={(e) => setMode(e.target.value as "light" | "dark")}>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
          {(
            [
              ["Brand (primary)", primary, setPrimary],
              ["Danger", danger, setDanger],
              ["Success", success, setSuccess],
            ] as const
          ).map(([label, value, set]) => (
            <label key={label} style={control}>
              {label}
              <input type="color" value={value} onChange={(e) => set(e.target.value)} />
            </label>
          ))}
          <label style={control}>
            Corner radius: {radius}px
            <input type="range" min={0} max={16} value={radius} onChange={(e) => setRadius(+e.target.value)} />
          </label>
          <label style={control}>
            Spacing base: {spacing}px
            <input type="range" min={6} max={16} value={spacing} onChange={(e) => setSpacing(+e.target.value)} />
          </label>
          <label style={control}>
            Font size: {font}px
            <input type="range" min={12} max={18} value={font} onChange={(e) => setFont(+e.target.value)} />
          </label>
          <div style={{ ...control, fontFamily: "var(--font-mono)" }}>
            accent text {vars["--color-accent-text"]} · on accent {vars["--color-on-accent"]}
          </div>
        </div>
        <Sample />
      </div>
    );
  },
};

const tokenOf = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** Behaviour of createTheme / resetTheme and the contrast helpers. */
export const ThemeEngine: Story = {
  render: () => <Sample />,
  play: async () => {
    try {
      await expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
      // A light yellow brand still yields readable accent text on white.
      const text = ensureContrast("#facc15", ["#ffffff"]);
      await expect(contrastRatio(text, "#ffffff")).toBeGreaterThanOrEqual(4.5);

      createTheme({ light: { primary: "#facc15" }, dark: { primary: "#1e3a8a" } });
      await expect(tokenOf("--color-accent")).toBe("#facc15");
      await expect(contrastRatio(tokenOf("--color-accent-text"), "#ffffff")).toBeGreaterThanOrEqual(4.5);
      // Yellow is too light for white labels: dark text goes on it instead.
      await expect(tokenOf("--color-on-accent")).toBe("#111827");
      await expect(tokenOf("--color-accent-rgb")).toBe("250, 204, 21");

      // Switching mode alone keeps the custom theme and uses its dark values.
      createTheme({ palette: { mode: "dark" } });
      await expect(document.documentElement.dataset.theme).toBe("dark");
      await expect(tokenOf("--color-accent")).toBe("#1e3a8a");
      // Dark navy as text on the dark surface is lifted until it reads.
      await expect(contrastRatio(tokenOf("--color-accent-text"), "#13181f")).toBeGreaterThanOrEqual(4.5);

      // Scales: radius base 12 doubles the radius tokens (md is 6 by default).
      createTheme({ borderRadius: { base: 12 } });
      await expect(tokenOf("--radius-md")).toBe("12px");

      resetTheme();
      createTheme({ palette: { mode: "light" } });
      await expect(tokenOf("--color-accent")).toBe("#1a2448");
      await expect(tokenOf("--radius-md")).toBe("6px");
    } finally {
      resetTheme();
      createTheme({ palette: { mode: "light" } });
    }
  },
};
