import { portfolio } from "@r_masseater/masseater-utils/ui/portfolio";

export const BASE_DIR = "nikogori";

export const BASE_PATH = `/${BASE_DIR}`;

export const SITE_URL = `${portfolio.url}${BASE_PATH}`;

export const DISPLAY_HOST = `${new URL(portfolio.url).host}${BASE_PATH}`;

export const ASSETS_DIR = `${BASE_DIR}/assets`;

export const OUTDIR = "dist";

export const PAGES = [
  "",
  "okitara-saiteita",
  "hikari-no-henji",
  "mada-atatakai",
  "mada-atatakai-v2",
] as const;
