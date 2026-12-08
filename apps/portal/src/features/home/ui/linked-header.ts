import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option } from "effect";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/shared/routes/index.ts";
import type { AppRouteValue } from "#/shared/routes/index.ts";
import { CardHeader } from "#/shared/ui/index.ts";

/** @hime5 portal.linked-header.header-link */
const HEADER_LINK = "text-link text-sm underline underline-offset-3";

/** @stability experimental */
export const LinkedHeader = <Msg>({
  html,
  title,
  meta = Option.none(),
  label,
  route,
}: Readonly<{
  html: Html.H<Msg>;
  title: string;
  meta?: Option.Option<string>;
  label: string;
  route: AppRouteValue;
}>): HtmlElement<Msg, "header"> =>
  CardHeader({ html, title, meta }).children(
    RouteLink({ html, routes: AppRoute, route }).class(HEADER_LINK).children(label),
  );
