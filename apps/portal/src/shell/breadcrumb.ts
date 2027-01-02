import { Cluster, Icon, Link, Text, hrefOf } from "@r_masseater/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { ChevronRight } from "lucide";

import { messages } from "#/config/index.ts";
import { AppRoute } from "#/routes/index.ts";
import type { AppRouteValue } from "#/routes/index.ts";
import { currentOf } from "#/ui/index.ts";

import { crumbsOf } from "./crumbs.ts";
import type { Crumb } from "./crumbs.ts";

/** @hime5 portal.breadcrumb.leading-crumb-index */
const LEADING_CRUMB_INDEX = 0;

const crumbText = <Msg>({
  html,
  crumb,
  last,
}: Readonly<{ html: Html.H<Msg>; crumb: Crumb; last: boolean }>): View.Content<Msg> =>
  Option.match(crumb.to, {
    onNone: () =>
      Text(html.span, { quiet: !last, bold: last, truncate: true })
        .attr("aria-current", Option.getOrUndefined(currentOf(last)))
        .children(crumb.label),
    onSome: (route) =>
      Text(Link(html, { href: hrefOf(AppRoute, route), quiet: true }), {
        quiet: true,
        truncate: true,
      }).children(crumb.label),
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
}>): ReturnType<Html.H<Msg>["li"]["attr"]> =>
  Cluster(html.li.key(crumb.key), { gap: "xs", nowrap: true }).children(
    !first &&
      Text(Icon(html, { node: ChevronRight, size: "sm", directional: true }), { quiet: true }),
    crumbText({ html, crumb, last }),
  );

/** @stability experimental */
export const Breadcrumb = <Msg>({
  html,
  route,
}: Readonly<{ html: Html.H<Msg>; route: AppRouteValue }>): ReturnType<
  Html.H<Msg>["nav"]["attr"]
> => {
  const crumbs = crumbsOf(route);
  const last = Arr.last(crumbs);
  const items = pipe(
    crumbs,
    Arr.map((crumb, index) =>
      CrumbItem({
        html,
        crumb,
        first: index === LEADING_CRUMB_INDEX,
        last: Option.contains(last, crumb),
      }),
    ),
  );
  return html.nav
    .attr("aria-label", messages.text("breadcrumb"))
    .children(Text(Cluster(html.ol, { gap: "xs", nowrap: true }), { size: "sm" }).children(items));
};
