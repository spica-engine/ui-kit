import path from "node:path";
import type { StorybookConfig } from "@storybook/react-vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { mergeConfig } from "vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.mdx", "../src/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y", "@storybook/addon-vitest"],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
  staticDirs: ["../public"],
  typescript: {
    reactDocgen: "react-docgen-typescript",
    reactDocgenTypescriptOptions: {
      shouldExtractLiteralValuesFromEnum: true,
      shouldRemoveUndefinedFromOptional: true,
      // Keep MUI/antd/DOM props out of the Controls tables.
      propFilter: (prop) => (prop.parent ? !/node_modules/.test(prop.parent.fileName) : true),
    },
  },
  async viteFinal(viteConfig) {
    return mergeConfig(viteConfig, {
      // Mirror tsconfig "baseUrl: src" + "paths" (CRA resolves these via react-app-rewired).
      // .storybook/tsconfig.json also covers *.stories.tsx (excluded from the library tsconfig),
      // so story files can use the same aliases as components.
      plugins: [
        tsconfigPaths({
          projects: [
            path.resolve(import.meta.dirname, "../tsconfig.json"),
            path.resolve(import.meta.dirname, "tsconfig.json"),
          ],
        }),
      ],
      // Pre-bundle heavy CJS deps up front so the first (Vitest) run doesn't hit a
      // mid-run dependency re-optimisation + reload.
      optimizeDeps: {
        include: [
          "leaflet",
          "react-leaflet",
          "lexical",
          "@lexical/react/LexicalComposer",
          "@lexical/react/LexicalRichTextPlugin",
          "@lexical/react/LexicalContentEditable",
          "@lexical/react/LexicalHistoryPlugin",
          "@lexical/react/LexicalErrorBoundary",
          "@lexical/react/LexicalComposerContext",
          "@lexical/react/LexicalAutoFocusPlugin",
          "chart.js",
          "react-chartjs-2",
          "chartjs-plugin-zoom",
          "chartjs-plugin-annotation",
          "chartjs-adapter-date-fns",
          "antd",
          "antd/es/date-picker/locale/en_US",
          "dayjs",
          "formik",
          "react-dropzone",
          "react-grid-layout",
          "lodash",
        ],
      },
      css: {
        preprocessorOptions: {
          // Same as rollup's sass includePaths: lets SCSS do `@use "styles/mixins"`.
          scss: { loadPaths: [path.resolve(import.meta.dirname, "../src")] },
        },
      },
    });
  },
};

export default config;
