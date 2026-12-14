import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/routes/index.ts";

/** @stability experimental */
export const PersonLink = <Msg>(
  html: Html.H<Msg>,
  { id, name }: Readonly<{ id: number; name: string }>,
): HtmlElement<Msg, "a"> =>
  html.a
    .class("hover:underline")
    .attr("href", AppRoute.print(AppRoute.Person({ params: { id } })))
    .attr("translate", "no")
    .children(verbatim(name));
