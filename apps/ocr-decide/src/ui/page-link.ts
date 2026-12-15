import { Link, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/config/index.ts";

/** @stability experimental */
export const PageLink = <Msg>({
  html,
  route,
}: Readonly<{ html: Html.H<Msg>; route: typeof AppRoute.Type }>): HtmlElement<Msg, "a"> =>
  Text(Link(html, { href: AppRoute.print(route) }), { size: "sm" });
