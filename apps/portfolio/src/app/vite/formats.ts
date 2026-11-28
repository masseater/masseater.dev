import type { PluginOption } from "vite-plus";

import mdx from "#/app/vite/markdown/mdx.config.ts";

export const formats = (): PluginOption[] => [mdx];
