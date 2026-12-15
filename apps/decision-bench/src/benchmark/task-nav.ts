import type { LocalizedText } from "@masseater.dev/plover";
import { verbatim } from "@masseater.dev/plover";
import { Link, List, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { tasks } from "#/benchmark/ranking.ts";
import { AppRoute, messages } from "#/config/index.ts";
import type { AppRouteType } from "#/config/index.ts";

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
}>): HtmlElement<Msg, "li"> => {
  const path = AppRoute.print(target);
  const current = Option.liftPredicate(path, (shown) => shown === AppRoute.print(route));
  const link = Link(html, { href: path, quiet: true });
  const marked = current.pipe(Option.as("page" as const), Option.getOrUndefined);
  return html.li.key(path).children(
    Text(link, { quiet: Option.isNone(current), bold: Option.isSome(current) })
      .attr("aria-current", marked)
      .children(text),
  );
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
  const overview = navLink({
    html,
    route,
    target: AppRoute.Leaderboard(),
    text: messages.text("overview"),
  });
  return Text(html.nav, { size: "sm" })
    .attr("aria-label", messages.text("pages"))
    .children(List(html.ul, { inline: true, gap: "lg" }).children(overview, ...taskLinks));
};
