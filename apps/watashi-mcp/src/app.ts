import { page, pages, verbatim } from "@r_masseater/plover";
import { NotFoundHeading, Main } from "@r_masseater/plover/ui";

import { SITE_NAME } from "#/config/index.ts";
import { messages } from "#/messages.ts";
import { AppRoute } from "#/routes/index.ts";
import { theme } from "#/theme.ts";

import { HomePage } from "./home-page.ts";

type PageHead = ReturnType<ReturnType<typeof pages>["headOf"]>;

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
    view: (html) => Main(html, { width: "sm" }).children(NotFoundHeading(html)),
  },
  site: SITE,
  i18n: messages,
  theme,
  visibility: "private",
});
