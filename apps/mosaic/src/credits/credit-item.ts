import { Cluster, Link, Text, VisuallyHidden } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Tile } from "@thumb-mosaic/mosaic";
import type { Html } from "effect/ui/html";

import { ServiceIcon } from "#/ui/index.ts";

/** @stability experimental */
export const CreditItem = <Msg>({
  html,
  tile: [cell, name, artist, url, service],
}: Readonly<{ html: Html.H<Msg>; tile: typeof Tile.Type }>): HtmlElement<Msg, "li"> =>
  Cluster(html.li, { gap: "sm", align: "baseline" })
    .key(`${cell}`)
    .children(
      Text(Link(html, { href: url, external: true, quiet: true }), { bold: true }).children(name),
      Text(Cluster(html.span, { gap: "sm" }), { quiet: true }).children(
        html.span.children(artist),
        ServiceIcon({ html, service }),
        VisuallyHidden(html.span).children(service),
      ),
    );
