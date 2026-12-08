import { FailedPage, NotFoundHeading } from "@masseater.dev/effect-ui";
import { pages } from "@masseater.dev/plover";

import { SITE_NAME } from "#/shared/config/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";

import { lifePages } from "./life-pages.ts";
import { memoPages } from "./memo-pages.ts";
import { PortalShell } from "./shell/portal-shell.ts";
import { toolPages } from "./tool-pages.ts";

/** @hime5 portal.app.site */
const SITE = {
  name: SITE_NAME,
  lang: "ja",
  themeColor: "#18181b",
  colorScheme: "light dark",
} as const;

/** @hime5 portal.app.app @stability experimental */
export const app = pages(AppRoute, {
  shell: PortalShell,
  pages: { ...toolPages, ...memoPages, ...lifePages },
  notFound: {
    head: { title: "ページが見つかりません", description: "このアドレスにはページがありません。" },
    view: NotFoundHeading,
  },
  site: SITE,
  error: FailedPage,
  visibility: "private",
});
