import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { PageHead } from "@masseater.dev/plover";
import { Option } from "effect";
import type { Html } from "effect/ui/html";

import { AppRoute, messages } from "#/config/index.ts";
import type { AppRouteType } from "#/config/index.ts";
import { LeaderboardPage } from "#/leaderboard/index.ts";
import { NotFoundPage } from "#/not-found/index.ts";
import { TaskPage, taskOf } from "#/task/index.ts";

import { controlsOf } from "./controls.ts";
import type { AppMsg, AppState } from "./model.ts";

/** @stability experimental */
export const notFoundHead = (): PageHead => ({
  title: messages.text("notFound"),
  description: messages.text("description"),
});

/** @stability experimental */
export const pageHeadOf = (route: AppRouteType): PageHead =>
  AppRoute.match(route, {
    Leaderboard: () => ({
      title: messages.text("siteTitle"),
      description: messages.text("description"),
    }),
    Task: ({ params }) =>
      Option.match(taskOf(params.task), {
        onNone: notFoundHead,
        onSome: ({ label }) => ({
          title: verbatim(label),
          description: messages.text("description"),
        }),
      }),
    Unknown: notFoundHead,
  });

/** @stability experimental */
export const pageOf = (
  html: Html.H<AppMsg>,
  model: AppState,
  route: AppRouteType,
): HtmlElement<AppMsg, "main"> => {
  const controls = controlsOf(model, route);
  return AppRoute.match(route, {
    Leaderboard: () => LeaderboardPage({ html, controls }),
    Task: ({ params }) =>
      Option.match(taskOf(params.task), {
        onNone: () => NotFoundPage(html),
        onSome: (info) => TaskPage({ html, info, controls }),
      }),
    Unknown: () => NotFoundPage(html),
  });
};
