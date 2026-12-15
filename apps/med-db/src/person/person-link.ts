import { verbatim } from "@masseater.dev/plover";
import { Link } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/routes/index.ts";

/** @stability experimental */
export const PersonLink = <Msg>(
  html: Html.H<Msg>,
  { id, name }: Readonly<{ id: number; name: string }>,
): HtmlElement<Msg, "a"> =>
  Link(html, { href: AppRoute.print(AppRoute.Person({ params: { id } })), quiet: true })
    .attr("translate", "no")
    .children(verbatim(name));
