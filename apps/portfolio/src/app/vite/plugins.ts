import { plugin as effectUi } from "@effect/ui/html/HtmlServerVite";
import { effectUiMarkdownPlugin } from "@masseater.dev/entry-markdown/vite";
import tailwindcss from "@tailwindcss/vite";
import type { Plugin, PluginOption } from "vite-plus";

import { remarkSitePlugins } from "#/app/vite/markdown/remark-plugins.ts";
import { seikinTechniques } from "#/app/vite/seikin/seikin-techniques.ts";

import { clientAssets } from "./client-assets.ts";

const nodeDependenciesInTests = (): Plugin => ({
  name: "portfolio:node-dependencies-in-tests",
  apply: (_config, { mode }) => mode === "test",
  configEnvironment: {
    order: "post",
    handler: (_name, options): void => {
      options.resolve = { ...options.resolve, noExternal: [] };
    },
  },
});

export const portfolioPlugins = (): PluginOption[] => [
  ...seikinTechniques(),
  effectUiMarkdownPlugin(remarkSitePlugins),
  tailwindcss(),
  ...clientAssets(),
  effectUi({ entry: "/src/app/entry.server.ts" }),
  nodeDependenciesInTests(),
];
