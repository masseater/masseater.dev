import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { tasks } from "#/shared/benchmark/model/ranking.ts";
import { AppRoute } from "#/shared/config/index.ts";
import type { AppRouteType } from "#/shared/config/index.ts";

/** @hime5 decision-bench.task-nav.overview */
const OVERVIEW = "概要";

/** @hime5 decision-bench.task-nav.link-class */
const LINK_CLASS = {
  current: "text-foreground font-semibold",
  other: "text-muted-foreground hover:text-foreground",
} as const;

const navLink = <Msg>({
  html,
  route,
  target,
  text,
}: Readonly<{
  html: Html.H<Msg>;
  route: AppRouteType;
  target: AppRouteType;
  text: string;
}>): HtmlElement<Msg, "a"> => {
  const path = AppRoute.print(target);
  const current = Option.liftPredicate(path, (shown) => shown === AppRoute.print(route));
  return RouteLink({ html, routes: AppRoute, route: target })
    .key(path)
    .class(
      Option.match(current, { onNone: () => LINK_CLASS.other, onSome: () => LINK_CLASS.current }),
    )
    .attr("aria-current", current.pipe(Option.as("page" as const), Option.getOrUndefined))
    .children(text);
};

/** @stability experimental */
export const TaskNav = <Msg>({
  html,
  route,
}: Readonly<{ html: Html.H<Msg>; route: AppRouteType }>): HtmlElement<Msg, "nav"> => {
  const taskLinks = pipe(
    tasks,
    Arr.map(({ task, label }) =>
      navLink({ html, route, target: AppRoute.Task({ params: { task } }), text: label }),
    ),
  );
  return html.nav
    .class("flex flex-wrap gap-x-6 gap-y-2 text-sm")
    .attr("aria-label", "ページ")
    .children(
      navLink({ html, route, target: AppRoute.Leaderboard(), text: OVERVIEW }),
      ...taskLinks,
    );
};
