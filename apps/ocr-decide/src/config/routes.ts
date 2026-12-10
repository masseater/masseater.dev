import { Route } from "effect/ui";

/**
 * @hime5 ocr-decide.routes.app-route
 * @stability experimental
 */
export const AppRoute = Route.union({
  Extract: Route.make("/"),
  Measurements: Route.make("/measurements"),
  OcrEngines: Route.make("/ocr-engines"),
  Unknown: Route.make("/*"),
});
