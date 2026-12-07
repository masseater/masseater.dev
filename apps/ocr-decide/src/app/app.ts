import type { Html } from "@effect/ui/html";
import {
  FailedPage,
  NOT_FOUND,
  NotFoundHeading,
  SiteStage,
  STAGE_SOURCES,
} from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { pages, routed } from "@masseater.dev/plover";
import type { PageHead } from "@masseater.dev/plover";
import { portfolio } from "@r_masseater/masseater-utils/ui/portfolio";
import { BROWSER_SOURCES } from "@r_masseater/ocr-decide";

import { ExtractPage } from "#/pages/extract/index.ts";
import { MeasurementsPage } from "#/pages/measurements/index.ts";
import { OcrEnginesPage } from "#/pages/ocr-engines/index.ts";
import { AppRoute, BASE_PATH, COPY } from "#/shared/config/index.ts";

const SITE = {
  name: COPY.title,
  lang: "ja",
  themeColor: "#ffffff",
  colorScheme: "light",
} as const;

const headOf = (route: typeof AppRoute.Type): PageHead => ({
  title: AppRoute.match(route, {
    Extract: () => COPY.title,
    Measurements: () => COPY.measurements,
    OcrEngines: () => COPY.ocrEngines,
    NotFound: () => NOT_FOUND,
    Unknown: () => NOT_FOUND,
  }),
  description: COPY.description,
});

const NotFound = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  html.main.class("p-8").children(NotFoundHeading(html));

const App = routed(AppRoute, (html, route) =>
  SiteStage({
    html,
    children: [
      AppRoute.match(route, {
        Extract: () => html.keepAlive((kept) => ExtractPage(kept, { key: "extract" })),
        Measurements: () => MeasurementsPage(html, { key: "measurements" }),
        OcrEngines: () => OcrEnginesPage(html, { key: "ocr-engines" }),
        NotFound: () => NotFound(html),
        Unknown: () => NotFound(html),
      }),
    ],
  }),
);

/** @stability experimental */
export const app = pages({
  root: App,
  routes: AppRoute,
  site: SITE,
  head: headOf,
  error: FailedPage,
  visibility: { origin: portfolio.url, image: `${BASE_PATH}/og.png`, indexed: false },
  published: true,
  csp: { ...STAGE_SOURCES, ...BROWSER_SOURCES },
  prerender: [
    AppRoute.print(AppRoute.Extract()),
    AppRoute.print(AppRoute.Measurements()),
    AppRoute.print(AppRoute.OcrEngines()),
  ],
});
