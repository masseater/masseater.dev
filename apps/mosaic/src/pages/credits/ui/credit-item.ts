import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Tile } from "@thumb-mosaic/mosaic";

import { ServiceIcon } from "#/shared/ui/index.ts";

/** @stability experimental */
export const CreditItem = <Msg>({
  html,
  tile: [cell, name, artist, url, service],
}: Readonly<{ html: Html.H<Msg>; tile: typeof Tile.Type }>): HtmlElement<Msg, "li"> =>
  html.li
    .key(`${cell}`)
    .class("flex flex-col py-2 text-sm sm:flex-row sm:items-baseline sm:gap-3")
    .children(
      html.a
        .attrs({ href: url, target: "_blank", rel: "noreferrer" })
        .class("font-medium hover:underline")
        .children(name),
      html.span
        .class("text-muted-foreground flex items-center gap-3")
        .children(
          html.span.children(artist),
          ServiceIcon({ html, service, size: "small" }),
          html.span.class("sr-only").children(service),
        ),
    );
