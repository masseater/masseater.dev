import {
  PathSiteStage,
  pathSitePages,
  pathSiteTheme,
} from "@masseater.dev/cloudflare-account/path-site-pages";
import { layout, page, pages, verbatim } from "@masseater.dev/plover";
import type { LocalizedText, PageHead } from "@masseater.dev/plover";
import { NotFoundHeading, Main } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { BROWSER_SOURCES } from "@r_masseater/ocr-decide";
import type { Html } from "effect/ui/html";

import { AppRoute, BASE_PATH, COPY } from "#/config/index.ts";
import { ExtractPage } from "#/extract/index.ts";
import { MeasurementsPage } from "#/measurements/index.ts";
import { messages } from "#/messages.ts";
import { OcrEnginesPage } from "#/ocr-engines/index.ts";

const headOf = (title: () => LocalizedText) => (): PageHead => ({
  title: title(),
  description: messages.text("description"),
});

const NotFound = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  Main(html, { width: "md" }).children(NotFoundHeading(html));

/**
 * @hime5 ocr-decide.app.app
 * @stability experimental
 */
export const app = pages(AppRoute, {
  shell: layout(AppRoute, {
    name: "SiteStage",
    view: (html, content) => PathSiteStage(html, [content]),
  }),
  pages: {
    Extract: page(ExtractPage, { head: headOf(() => verbatim(COPY.title)) }),
    Measurements: page(MeasurementsPage, {
      head: headOf(() => messages.text("measurements")),
      prefetch: false,
    }),
    OcrEngines: page(OcrEnginesPage, {
      head: headOf(() => messages.text("ocrEngines")),
      prefetch: false,
    }),
  },
  notFound: { head: headOf(() => messages.text("notFound")), view: NotFound },
  i18n: messages,
  theme: pathSiteTheme,
  ...pathSitePages({
    basePath: BASE_PATH,
    name: COPY.title,
    indexed: false,
    routes: ["/", "/measurements", "/ocr-engines"],
  }),
  csp: BROWSER_SOURCES,
  prerender: [
    AppRoute.print(AppRoute.Extract()),
    AppRoute.print(AppRoute.Measurements()),
    AppRoute.print(AppRoute.OcrEngines()),
  ],
});
