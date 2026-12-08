import type { Plugin } from "vite-plus";

import { ogImage } from "#/vite/og/index.ts";

import { assetRedirects } from "./asset-redirects.ts";

export const clientAssets = (): readonly Plugin[] => [assetRedirects(), ogImage()];
