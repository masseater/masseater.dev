import { pathSitePages } from "@masseater.dev/cloudflare-account/path-site-pages";
import { NOT_FOUND, NotFoundHeading, SiteStage, STAGE_SOURCES } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { layout, page, pages } from "@masseater.dev/plover";
import type { PageHead } from "@masseater.dev/plover";
import { BROWSER_SOURCES } from "@r_masseater/ocr-decide";
import type { Html } from "effect/ui/html";

import { ExtractPage } from "#/features/extract/index.ts";
import { MeasurementsPage } from "#/features/measurements/index.ts";
import { OcrEnginesPage } from "#/features/ocr-engines/index.ts";
import { AppRoute, BASE_PATH, COPY } from "#/shared/config/index.ts";

const headOf = (title: string) => (): PageHead => ({ title, description: COPY.description });

const NotFound = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  html.main.class("p-8").children(NotFoundHeading(html));

/** @hime5 ocr-decide.app.app @stability experimental */
export const app = pages(AppRoute, {
  shell: layout(AppRoute, {
    name: "SiteStage",
    view: (html, content) => SiteStage({ html, children: [content] }),
  }),
  pages: {
    Extract: page(ExtractPage, { head: headOf(COPY.title) }),
    Measurements: page(MeasurementsPage, { head: headOf(COPY.measurements), prefetch: false }),
    OcrEngines: page(OcrEnginesPage, { head: headOf(COPY.ocrEngines), prefetch: false }),
  },
  notFound: { head: { title: NOT_FOUND, description: COPY.description }, view: NotFound },
  ...pathSitePages({ basePath: BASE_PATH, name: COPY.title, indexed: false }),
  csp: { ...STAGE_SOURCES, ...BROWSER_SOURCES },
  prerender: [
    AppRoute.print(AppRoute.Extract()),
    AppRoute.print(AppRoute.Measurements()),
    AppRoute.print(AppRoute.OcrEngines()),
  ],
});
