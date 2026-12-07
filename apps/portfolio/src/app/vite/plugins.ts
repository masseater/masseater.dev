import { effectUiMarkdownPlugin } from "@masseater.dev/entry-markdown/vite";
import { plover } from "@masseater.dev/plover/vite";
import type { Plugin, PluginOption } from "vite-plus";

import { remarkSitePlugins } from "#/app/vite/markdown/remark-plugins.ts";
import { seikinTechniques } from "#/app/vite/seikin/seikin-techniques.ts";

import { afterBuild } from "./after-build.ts";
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
  ...clientAssets(),
  plover(),
  afterBuild(),
  nodeDependenciesInTests(),
];
