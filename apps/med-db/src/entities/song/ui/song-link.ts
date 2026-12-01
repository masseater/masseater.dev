import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import { AppRoute } from "#/shared/routes/index.ts";

/** @stability experimental */
export const SongLink = <Msg>(
  html: Html.H<Msg>,
  { id, title }: Readonly<{ id: number; title: string }>,
): HtmlElement<Msg, "a"> =>
  html.a
    .class("hover:underline")
    .attr("href", AppRoute.print(AppRoute.Song({ params: { id } })))
    .children(title);
