import { portfolio } from "@masseater.dev/cloudflare-account/portfolio";

/** @hime5 nikogori.site.base-dir */
export const BASE_DIR = "nikogori";

/** @hime5 nikogori.site.base-path */
export const BASE_PATH = `/${BASE_DIR}`;

/** @hime5 nikogori.site.site-url */
export const SITE_URL = `${portfolio.url}${BASE_PATH}`;

/** @hime5 nikogori.site.display-host */
export const DISPLAY_HOST = `${new URL(portfolio.url).host}${BASE_PATH}`;

/** @hime5 nikogori.site.assets-dir */
export const ASSETS_DIR = `${BASE_DIR}/assets`;

/** @hime5 nikogori.site.outdir */
export const OUTDIR = "dist";

/** @hime5 nikogori.site.pages */
export const PAGES = [
  "",
  "okitara-saiteita",
  "hikari-no-henji",
  "mada-atatakai",
  "mada-atatakai-v2",
] as const;
