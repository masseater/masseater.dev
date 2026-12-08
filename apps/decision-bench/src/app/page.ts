import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { PageHead } from "@masseater.dev/plover";
import { Option } from "effect";
import type { Html } from "effect/ui/html";

import { LeaderboardPage } from "#/features/leaderboard/index.ts";
import { NOT_FOUND_TITLE, NotFoundPage } from "#/features/not-found/index.ts";
import { TaskPage, taskOf } from "#/features/task/index.ts";
import { AppRoute, SITE_TITLE } from "#/shared/config/index.ts";
import type { AppRouteType } from "#/shared/config/index.ts";

import { controlsOf } from "./controls.ts";
import type { AppMsg, AppState } from "./model.ts";

/** @hime5 decision-bench.page.description */
const DESCRIPTION = "decision model が日本語のタスクをどれだけ正しく判定できるかのリーダーボード";

/** @hime5 decision-bench.page.not-found-head @stability experimental */
export const NOT_FOUND_HEAD: PageHead = { title: NOT_FOUND_TITLE, description: DESCRIPTION };

/** @stability experimental */
export const pageHeadOf = (route: AppRouteType): PageHead =>
  AppRoute.match(route, {
    Leaderboard: () => ({ title: SITE_TITLE, description: DESCRIPTION }),
    Task: ({ params }) =>
      Option.match(taskOf(params.task), {
        onNone: () => NOT_FOUND_HEAD,
        onSome: ({ label }) => ({ title: label, description: DESCRIPTION }),
      }),
    Unknown: () => NOT_FOUND_HEAD,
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
