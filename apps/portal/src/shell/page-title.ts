import { Heading, VisuallyHidden } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { AppRoute, detailOf } from "#/routes/index.ts";
import type { AppRouteValue } from "#/routes/index.ts";

import { crumbsOf } from "./crumbs.ts";

/** @stability experimental */
export const PageTitle = <Msg>(
  html: Html.H<Msg>,
  route: AppRouteValue,
): readonly HtmlElement<Msg, "div">[] =>
  pipe(
    Option.liftPredicate(
      route,
      (shown) => !AppRoute.guards.NotFound(shown) && Option.isNone(detailOf(shown)),
    ),
    Option.flatMap((shown) => Arr.last(crumbsOf(shown))),
    Option.map((crumb) =>
      VisuallyHidden(html.div).children(Heading(html, { level: 1 }).children(crumb.label)),
    ),
    Option.toArray,
  );
