import { pathSitePages } from "@masseater.dev/cloudflare-account/path-site-pages";
import { page, pages } from "@masseater.dev/plover";

import { DemoPage } from "#/features/demo/index.ts";
import { NotFoundPage } from "#/features/not-found/index.ts";
import { AppRoute, BASE_PATH, hero, notFound, siteName } from "#/shared/config/index.ts";

/** @hime5 rpp-kit-demo.app.app @stability experimental */
export const app = pages(AppRoute, {
  pages: {
    Demo: page(DemoPage, { head: () => ({ title: siteName, description: hero.title }) }),
  },
  notFound: { head: { title: notFound.title, description: hero.title }, view: NotFoundPage },
  ...pathSitePages({ basePath: BASE_PATH, name: siteName, indexed: false }),
  csp: { script: ["'wasm-unsafe-eval'"], worker: ["blob:"] },
  prerender: [AppRoute.print(AppRoute.Demo())],
});
