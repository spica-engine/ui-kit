import React, { useEffect } from "react";
import type { Preview, Decorator } from "@storybook/react-vite";
// Global tokens, fonts and base styles — the same files the library bundles into dist/index.css.
import "../src/index.scss";
import { createTheme } from "../src/theme/createTheme";
import { setDensity } from "../src/theme/density";
import { LayerManagerProvider } from "../src/components/atoms/layer-manager/LayerManager";

const withTheme: Decorator = (Story, context) => {
  const mode = (context.globals.theme as "light" | "dark") ?? "light";
  const density = (context.globals.density as "comfortable" | "compact") ?? "comfortable";
  const direction = (context.globals.direction as "ltr" | "rtl") ?? "ltr";
  useEffect(() => {
    createTheme({ palette: { mode } });
  }, [mode]);
  useEffect(() => {
    setDensity(density);
  }, [density]);
  useEffect(() => {
    document.documentElement.dir = direction;
  }, [direction]);
  return (
    <LayerManagerProvider>
      <Story />
    </LayerManagerProvider>
  );
};

const preview: Preview = {
  tags: ["autodocs"],
  decorators: [withTheme],
  globalTypes: {
    theme: {
      description: "Light / dark palette (applied via createTheme)",
      toolbar: {
        title: "Theme",
        icon: "mirror",
        items: [
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
        dynamicTitle: true,
      },
    },
    density: {
      description: "Comfortable / compact spacing (setDensity)",
      toolbar: {
        title: "Density",
        icon: "component",
        items: [
          { value: "comfortable", title: "Comfortable" },
          { value: "compact", title: "Compact" },
        ],
        dynamicTitle: true,
      },
    },
    direction: {
      description: "Text direction (dir on <html>)",
      toolbar: {
        title: "Direction",
        icon: "transfer",
        items: [
          { value: "ltr", title: "Left to right" },
          { value: "rtl", title: "Right to left" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: "light", density: "comfortable", direction: "ltr" },
  parameters: {
    layout: "padded",
    controls: {
      matchers: { color: /(background|color)$/i, date: /Date$/i },
      sort: "requiredFirst",
    },
    a11y: {
      // "error" makes axe violations fail the Vitest run.
      test: "error",
    },
    options: {
      storySort: {
        order: ["Introduction", "Theming", "Atoms", ["*", "Inputs"], "Molecules", "Organisms"],
      },
    },
  },
};

export default preview;
