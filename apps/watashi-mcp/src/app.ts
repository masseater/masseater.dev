import { page, pages, verbatim } from "@masseater.dev/plover";
import type { PageHead } from "@masseater.dev/plover";
import { FailedPage, NotFoundHeading, Page } from "@masseater.dev/plover/ui";

import { SITE_NAME } from "#/config/index.ts";
import { messages } from "#/messages.ts";
import { AppRoute } from "#/routes/index.ts";
import { theme } from "#/theme.ts";

import { HomePage } from "./home-page.ts";

/** @hime5 watashi-mcp.app.site */
const SITE = { name: SITE_NAME } as const;

const home = (): PageHead => ({
  title: verbatim(SITE_NAME),
  description: messages.text("owner"),
});

/**
 * @hime5 watashi-mcp.app.app
 * @stability experimental
 */
export const app = pages(AppRoute, {
  pages: {
    Home: page(HomePage, { head: home }),
  },
  notFound: {
    head: () => ({ title: messages.text("notFound"), description: messages.text("owner") }),
    view: (html) => Page(html.main, { width: "sm" }).children(NotFoundHeading(html)),
  },
  site: SITE,
  i18n: messages,
  theme,
  error: FailedPage,
  visibility: "private",
});
