import React, { useEffect } from "react";
import type { Preview, Decorator } from "@storybook/react-vite";
// Global tokens, fonts and base styles — the same files the library bundles into dist/index.css.
import "../src/index.scss";
import { createTheme } from "../src/theme/createTheme";
import { LayerManagerProvider } from "../src/components/atoms/layer-manager/LayerManager";

const withTheme: Decorator = (Story, context) => {
  const mode = (context.globals.theme as "light" | "dark") ?? "light";
  useEffect(() => {
    createTheme({ palette: { mode } });
  }, [mode]);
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
  },
  initialGlobals: { theme: "light" },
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
        order: ["Introduction", "Atoms", ["*", "Inputs"], "Molecules", "Organisms"],
      },
    },
  },
};

export default preview;
