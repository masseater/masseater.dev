import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/routes/index.ts";
import type { AppRouteValue } from "#/routes/index.ts";
import { CardHeader } from "#/ui/index.ts";

/** @hime5 portal.linked-header.header-link */
const HEADER_LINK = "text-link text-sm underline underline-offset-3";

/** @stability experimental */
export const LinkedHeader = <Msg>({
  html,
  title,
  meta,
  label,
  route,
}: Readonly<{
  html: Html.H<Msg>;
  title: LocalizedText;
  meta?: LocalizedText | undefined;
  label: LocalizedText;
  route: AppRouteValue;
}>): HtmlElement<Msg, "header"> =>
  CardHeader({ html, title, meta }).children(
    RouteLink({ html, routes: AppRoute, route }).class(HEADER_LINK).children(label),
  );
