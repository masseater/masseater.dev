import { FailedPage, NotFoundHeading } from "@masseater.dev/effect-ui";
import { page, pages, verbatim } from "@masseater.dev/plover";
import type { PageHead } from "@masseater.dev/plover";

import { SITE_NAME } from "#/config/index.ts";
import { messages } from "#/messages.ts";
import { AppRoute } from "#/routes/index.ts";

import { HomePage } from "./home-page.ts";

/** @hime5 watashi-mcp.app.site */
const SITE = {
  name: SITE_NAME,
  themeColor: "#18181b",
  colorScheme: "light dark",
} as const;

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
    view: (html) => html.main.class("mx-auto max-w-sm p-6").children(NotFoundHeading(html)),
  },
  site: SITE,
  i18n: messages,
  error: FailedPage,
  visibility: "private",
});
