import { pages } from "@masseater.dev/plover";
import { FailedPage, NotFoundHeading } from "@masseater.dev/plover/ui";

import { SITE_NAME, messages } from "#/config/index.ts";
import { AppRoute } from "#/routes/index.ts";

import { lifePages } from "./life-pages.ts";
import { memoPages } from "./memo-pages.ts";
import { PortalShell } from "./shell/index.ts";
import { theme } from "./theme.ts";
import { toolPages } from "./tool-pages.ts";

/** @hime5 portal.app.site */
const SITE = { name: SITE_NAME } as const;

/**
 * @hime5 portal.app.app
 * @stability experimental
 */
export const app = pages(AppRoute, {
  shell: PortalShell,
  pages: { ...toolPages, ...memoPages, ...lifePages },
  notFound: {
    head: () => ({
      title: messages.text("notFoundTitle"),
      description: messages.text("notFoundDescription"),
    }),
    view: NotFoundHeading,
  },
  i18n: messages,
  theme,
  site: SITE,
  error: FailedPage,
  visibility: "private",
});
