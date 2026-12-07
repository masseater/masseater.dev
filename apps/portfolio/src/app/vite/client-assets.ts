import type { Plugin } from "vite-plus";

import { ogImage } from "#/app/vite/og/og-image.ts";

import { assetRedirects } from "./asset-redirects.ts";

export const clientAssets = (): readonly Plugin[] => [assetRedirects(), ogImage()];
