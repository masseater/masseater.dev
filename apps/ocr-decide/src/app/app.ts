import { Head } from "@effect/ui";
import { HtmlHead } from "@effect/ui/html";
import { routedSite } from "@masseater.dev/effect-ui";

import { ExtractPage } from "#/pages/extract/index.ts";
import { MeasurementsPage } from "#/pages/measurements/index.ts";
import { OcrEnginesPage } from "#/pages/ocr-engines/index.ts";
import { AppRoute, COPY } from "#/shared/config/index.ts";

const HEAD = [
  Head.title(COPY.title),
  HtmlHead.lang("ja"),
  HtmlHead.meta({ name: "robots", content: "noindex" }),
];

/** @stability experimental */
export const App = routedSite({
  routes: AppRoute,
  head: () => HEAD,
  page: (html, route) =>
    AppRoute.match(route, {
      Extract: () => html.keepAlive((kept) => ExtractPage(kept, { key: "extract" })),
      Measurements: () => MeasurementsPage(html, { key: "measurements" }),
      OcrEngines: () => OcrEnginesPage(html, { key: "ocr-engines" }),
      NotFound: () => html.main.class("p-8").children(COPY.notFound),
    }),
});
