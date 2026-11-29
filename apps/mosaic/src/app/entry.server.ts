import { layerHttp } from "@effect/ui/html/HtmlServerHttp";
import { siteDocument } from "@masseater.dev/effect-ui/site-server";
import { CHARACTERS } from "@thumb-mosaic/mosaic";
import { Array, pipe } from "effect";

import { AppRoute } from "#/shared/config/index.ts";

import { App } from "./app.ts";

/** @internal */
const pages = layerHttp(App, {
  routes: AppRoute,
  base: import.meta.env.BASE_URL,
  document: siteDocument,
});

export default pages;

export const prerender = [
  AppRoute.print(AppRoute.Gallery()),
  ...pipe(
    CHARACTERS,
    Array.flatMap(({ slug }) => [
      AppRoute.print(AppRoute.Mosaic({ params: { slug }, search: {} })),
      AppRoute.print(AppRoute.Credits({ params: { slug }, search: {} })),
    ]),
  ),
  AppRoute.print(AppRoute.NotFound()),
];
