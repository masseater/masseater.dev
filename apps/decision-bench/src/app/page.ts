import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { PageHead } from "@masseater.dev/plover";
import { Option } from "effect";

import { LeaderboardPage } from "#/pages/leaderboard/index.ts";
import { NOT_FOUND_TITLE, NotFoundPage } from "#/pages/not-found/index.ts";
import { TaskPage, taskOf } from "#/pages/task/index.ts";
import { AppRoute, SITE_TITLE } from "#/shared/config/index.ts";
import type { AppRouteType } from "#/shared/config/index.ts";

import { controlsOf } from "./controls.ts";
import type { AppMsg, AppState } from "./model.ts";

const DESCRIPTION = "decision model が日本語のタスクをどれだけ正しく判定できるかのリーダーボード";

/** @stability experimental */
export const pageHeadOf = (route: AppRouteType): PageHead =>
  AppRoute.match(route, {
    Leaderboard: () => ({ title: SITE_TITLE, description: DESCRIPTION }),
    Task: ({ params }) =>
      Option.match(taskOf(params.task), {
        onNone: () => ({ title: NOT_FOUND_TITLE, description: DESCRIPTION }),
        onSome: ({ label }) => ({ title: label, description: DESCRIPTION }),
      }),
    NotFound: () => ({ title: NOT_FOUND_TITLE, description: DESCRIPTION }),
    Unknown: () => ({ title: NOT_FOUND_TITLE, description: DESCRIPTION }),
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
    NotFound: () => NotFoundPage(html),
    Unknown: () => NotFoundPage(html),
  });
};
