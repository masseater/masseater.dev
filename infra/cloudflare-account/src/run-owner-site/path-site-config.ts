import { siteOgImage } from "@masseater.dev/og-card/vite";
import type { SiteOgImage } from "@masseater.dev/og-card/vite";
import { plover } from "@masseater.dev/plover/vite";
import { portfolio } from "@r_masseater/react-ui/portfolio";
import type { PluginOption, UserConfig } from "vite-plus";

import { alchemyTasks, deployCheckedBy, servesPage } from "./run-tasks.ts";

/** @hime5 cloudflare-account.path-site-config.og-title */
const OG_TITLE = 'property="og:title"';

/** @hime5 cloudflare-account.path-site-config.paper-card */
const PAPER_CARD = {
  paper: "#ffffff",
  ink: "#202122",
  subtle: "#54595d",
  ornament: "rule",
} as const;

/** @hime5 cloudflare-account.path-site-config.config */
export type PathSiteConfig = Readonly<{
  basePath: string;
  card: Pick<SiteOgImage, "name" | "description" | "face"> &
    Partial<Pick<SiteOgImage, "paper" | "ink" | "subtle" | "ornament">>;
  plugins?: readonly PluginOption[];
}>;

export const pathSiteConfig = ({ basePath, card, plugins = [] }: PathSiteConfig): UserConfig => ({
  base: `${basePath}/`,
  run: {
    tasks: {
      ...alchemyTasks,
      "deploy:production": deployCheckedBy({
        stage: "production",
        checks: [servesPage({ url: `${portfolio.url}${basePath}/`, marker: OG_TITLE })],
      }),
    },
  },
  test: { include: ["src/**/*.test.ts"] },
  plugins: [
    plover(),
    ...plugins,
    siteOgImage({ ...PAPER_CARD, ...card, host: `${new URL(portfolio.url).host}${basePath}` }),
  ],
});
