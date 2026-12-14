import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { tasks } from "#/benchmark/ranking.ts";
import { AppRoute, messages } from "#/config/index.ts";
import type { AppRouteType } from "#/config/index.ts";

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
  text: LocalizedText;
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
      navLink({ html, route, target: AppRoute.Task({ params: { task } }), text: verbatim(label) }),
    ),
  );
  return html.nav
    .class("flex flex-wrap gap-x-6 gap-y-2 text-sm")
    .attr("aria-label", messages.text("pages"))
    .children(
      navLink({ html, route, target: AppRoute.Leaderboard(), text: messages.text("overview") }),
      ...taskLinks,
    );
};
