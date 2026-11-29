import { layerHttp } from "@effect/ui/html/HtmlServerHttp";
import { siteDocument } from "@masseater.dev/effect-ui/site-server";
import { Array as Arr, pipe } from "effect";

import { songs } from "#/entities/song/index.ts";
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
  AppRoute.print(AppRoute.List()),
  AppRoute.print(AppRoute.NotFound()),
  ...pipe(
    songs,
    Arr.map(({ slug }) => AppRoute.print(AppRoute.Song({ params: { slug } }))),
  ),
];
