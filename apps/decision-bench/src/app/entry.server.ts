import { layerHttp } from "@effect/ui/html/HtmlServerHttp";
import { siteDocument } from "@masseater.dev/effect-ui/site-server";
import { Array as Arr, pipe } from "effect";

import { tasks } from "#/entities/benchmark/index.ts";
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
  AppRoute.print(AppRoute.Leaderboard()),
  AppRoute.print(AppRoute.NotFound()),
  ...pipe(
    tasks,
    Arr.map(({ task }) => AppRoute.print(AppRoute.Task({ params: { task } }))),
  ),
];
