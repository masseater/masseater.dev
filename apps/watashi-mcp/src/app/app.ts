import { FailedPage, NOT_FOUND, NotFoundHeading } from "@masseater.dev/effect-ui";
import { page, pages } from "@masseater.dev/plover";

import { SITE_NAME } from "#/shared/config/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";

import { HomePage } from "./home-page.ts";

/** @hime5 watashi-mcp.app.site */
const SITE = {
  name: SITE_NAME,
  lang: "ja",
  themeColor: "#18181b",
  colorScheme: "light dark",
} as const;

/** @hime5 watashi-mcp.app.owner */
const OWNER = "watashi-mcp の持ち主だけが使う画面です。";

const titled = (title: string) => (): Readonly<{ title: string; description: string }> => ({
  title,
  description: OWNER,
});

/** @hime5 watashi-mcp.app.app @stability experimental */
export const app = pages(AppRoute, {
  pages: {
    Home: page(HomePage, { head: titled(SITE_NAME) }),
  },
  notFound: {
    head: { title: NOT_FOUND, description: OWNER },
    view: (html) => html.main.class("mx-auto max-w-sm p-6").children(NotFoundHeading(html)),
  },
  site: SITE,
  error: FailedPage,
  visibility: "private",
});
