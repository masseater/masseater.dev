import { pathSitePages } from "@masseater.dev/cloudflare-account/path-site-pages";
import { page, pages, verbatim } from "@masseater.dev/plover";

import { AppRoute, BASE_PATH, siteName } from "#/config/index.ts";
import { DemoPage } from "#/demo/index.ts";
import { messages } from "#/messages.ts";
import { NotFoundPage } from "#/not-found/index.ts";
import { theme } from "#/theme.ts";

/**
 * @hime5 rpp-kit-demo.app.app
 * @stability experimental
 */
export const app = pages(AppRoute, {
  pages: {
    Demo: page(DemoPage, {
      head: () => ({ title: verbatim(siteName), description: messages.text("heroTitle") }),
    }),
  },
  notFound: {
    head: () => ({ title: messages.text("notFound"), description: messages.text("heroTitle") }),
    view: NotFoundPage,
  },
  i18n: messages,
  theme,
  ...pathSitePages({ basePath: BASE_PATH, name: siteName, indexed: false, routes: ["/"] }),
  csp: { script: ["'wasm-unsafe-eval'"], worker: ["blob:"] },
  prerender: [AppRoute.print(AppRoute.Demo())],
});
