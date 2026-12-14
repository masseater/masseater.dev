import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/routes/index.ts";

/** @stability experimental */
export const SongLink = <Msg>(
  html: Html.H<Msg>,
  { id, title }: Readonly<{ id: number; title: string }>,
): HtmlElement<Msg, "a"> =>
  html.a
    .class("hover:underline")
    .attr("href", AppRoute.print(AppRoute.Song({ params: { id } })))
    .attr("translate", "no")
    .children(verbatim(title));
