import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/routes/index.ts";

/** @stability experimental */
export const videoHref = (id: number): string => AppRoute.print(AppRoute.Video({ params: { id } }));

/** @stability experimental */
export const VideoLink = <Msg>(
  html: Html.H<Msg>,
  { id, title }: Readonly<{ id: number; title: string }>,
): HtmlElement<Msg, "a"> =>
  html.a
    .class("hover:underline")
    .attr("href", videoHref(id))
    .attr("translate", "no")
    .children(verbatim(title));
