import type { Html, HtmlHead } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option } from "effect";

import { LeaderboardPage } from "#/pages/leaderboard/index.ts";
import { NOT_FOUND_TITLE, NotFoundPage } from "#/pages/not-found/index.ts";
import { TaskPage, taskOf } from "#/pages/task/index.ts";
import { AppRoute } from "#/shared/config/index.ts";
import type { AppRouteType } from "#/shared/config/index.ts";
import { siteTitleHead, titleHead } from "#/shared/lib/head.ts";

import { controlsOf } from "./controls.ts";
import type { AppMsg, AppState } from "./model.ts";

/** @stability experimental */
export const pageHeadOf = (route: AppRouteType): readonly HtmlHead.Entry[] =>
  AppRoute.match(route, {
    Leaderboard: () => siteTitleHead,
    Task: ({ params }) =>
      Option.match(taskOf(params.task), {
        onNone: () => titleHead(NOT_FOUND_TITLE),
        onSome: ({ label }) => titleHead(label),
      }),
    NotFound: () => titleHead(NOT_FOUND_TITLE),
    Unknown: () => titleHead(NOT_FOUND_TITLE),
  });

/** @stability experimental */
export const pageOf = (html: Html.H<AppMsg>, model: AppState): HtmlElement<AppMsg, "main"> => {
  const controls = controlsOf(model);
  return AppRoute.match(model.route, {
    Leaderboard: () => LeaderboardPage({ html, controls }),
    Task: ({ params }) =>
      Option.match(taskOf(params.task), {
        onNone: () => NotFoundPage(html),
        onSome: (info) => TaskPage({ html, info, controls }),
      }),
    NotFound: () => NotFoundPage(html),
    Unknown: () => NotFoundPage(html),
  });
};
