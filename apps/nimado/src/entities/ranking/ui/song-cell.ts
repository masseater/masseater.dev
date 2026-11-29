import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import type { Ranked } from "#/entities/ranking/model/ranking.ts";

/** @stability experimental */
export const SongCell = <Msg>({
  html,
  entry,
  open,
  onToggle,
}: Readonly<{
  html: Html.H<Msg>;
  entry: Ranked;
  open: boolean;
  onToggle: Msg;
}>): HtmlElement<Msg, "button"> =>
  html.button
    .attrs({ type: "button", "aria-expanded": String(open) })
    .class("text-left")
    .on("click", onToggle)
    .children(
      html.span.class("font-medium").children(entry.name),
      html.span
        .class("text-muted-foreground flex flex-wrap gap-x-3 text-xs")
        .children(html.span.children(entry.artist), html.span.children(entry.published)),
    );
