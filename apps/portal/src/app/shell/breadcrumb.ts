import { Icon, RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { ChevronRight } from "lucide";

import { AppRoute } from "#/shared/routes/index.ts";
import type { AppRouteValue } from "#/shared/routes/index.ts";
import { currentOf } from "#/shared/ui/index.ts";

import { crumbsOf } from "./crumbs.ts";
import type { Crumb } from "./crumbs.ts";

/** @hime5 portal.breadcrumb.label */
const LABEL = "現在地";

/** @hime5 portal.breadcrumb.first */
const FIRST = 0;

const crumbText = <Msg>({
  html,
  crumb,
  last,
}: Readonly<{ html: Html.H<Msg>; crumb: Crumb; last: boolean }>): View.Content<Msg> =>
  Option.match(crumb.to, {
    onNone: () =>
      html.span
        .class(
          "text-muted-foreground aria-[current=page]:text-foreground truncate aria-[current=page]:font-bold",
        )
        .attr("aria-current", currentOf(last))
        .children(crumb.label),
    onSome: (route) =>
      RouteLink({ html, routes: AppRoute, route })
        .class(
          "text-muted-foreground hover:text-foreground truncate underline-offset-4 hover:underline",
        )
        .children(crumb.label),
  });

const CrumbItem = <Msg>({
  html,
  crumb,
  first,
  last,
}: Readonly<{
  html: Html.H<Msg>;
  crumb: Crumb;
  first: boolean;
  last: boolean;
}>): HtmlElement<Msg, "li"> =>
  html.li
    .key(crumb.label)
    .class("flex min-w-0 items-center gap-1.5")
    .children(
      !first && Icon({ html, node: ChevronRight }).class("text-muted-foreground size-3.5 shrink-0"),
      crumbText({ html, crumb, last }),
    );

const itemsOf = <Msg>({
  html,
  crumbs,
}: Readonly<{ html: Html.H<Msg>; crumbs: readonly Crumb[] }>): readonly HtmlElement<
  Msg,
  "li"
>[] => {
  const last = Arr.last(crumbs);
  return pipe(
    crumbs,
    Arr.map((crumb, index) =>
      CrumbItem({ html, crumb, first: index === FIRST, last: Option.contains(last, crumb) }),
    ),
  );
};

/** @stability experimental */
export const Breadcrumb = <Msg>({
  html,
  route,
}: Readonly<{ html: Html.H<Msg>; route: AppRouteValue }>): HtmlElement<Msg, "nav"> => {
  const items = itemsOf({ html, crumbs: crumbsOf(route) });
  return html.nav
    .class("min-w-0")
    .attr("aria-label", LABEL)
    .children(html.ol.class("flex min-w-0 items-center gap-1.5 text-sm").children(items));
};
