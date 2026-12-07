import { siteOgImage } from "@masseater.dev/og-card/vite";
import type { SiteOgImage } from "@masseater.dev/og-card/vite";
import { plover } from "@masseater.dev/plover/vite";
import { portfolio } from "@r_masseater/masseater-utils/ui/portfolio";
import type { PluginOption, UserConfig } from "vite-plus";

import { alchemyTasks, deployCheckedBy, servesPage } from "./run-tasks.ts";

const OG_TITLE = 'property="og:title"';

const PAPER_CARD = {
  paper: "#ffffff",
  ink: "#202122",
  subtle: "#54595d",
  ornament: "rule",
} as const;

export type PathSiteConfig = Readonly<{
  basePath: string;
  card: Pick<SiteOgImage, "name" | "description" | "face"> &
    Partial<Pick<SiteOgImage, "paper" | "ink" | "subtle" | "ornament">>;
  plugins?: readonly PluginOption[];
  checks?: (page: string) => readonly string[];
}>;

export const pathSiteConfig = ({
  basePath,
  card,
  plugins = [],
  checks = (): readonly string[] => [],
}: PathSiteConfig): UserConfig => {
  const page = `${portfolio.url}${basePath}/`;
  return {
    base: `${basePath}/`,
    run: {
      tasks: {
        ...alchemyTasks,
        "deploy:production": deployCheckedBy({
          stage: "production",
          checks: [servesPage({ url: page, marker: OG_TITLE }), ...checks(page)],
        }),
      },
    },
    test: { include: ["src/**/*.test.ts"] },
    plugins: [
      plover(),
      ...plugins,
      siteOgImage({ ...PAPER_CARD, ...card, host: `${new URL(portfolio.url).host}${basePath}` }),
    ],
  };
};
