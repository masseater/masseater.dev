import { Button, Cluster, Stack, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import type { Ranked } from "#/ranking/ranking.ts";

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
}>): HtmlElement<Msg, "button"> => {
  const meta = Text(Cluster(html.span, { gap: "sm" }), { size: "xs", quiet: true }).children(
    Text(html.span).children(entry.artist),
    Text(html.span).children(entry.published),
  );
  return Button(html, { onPress: onToggle, variant: "ghost", size: "sm", wide: true })
    .attr("aria-expanded", `${open}`)
    .children(
      Stack(html.span, { gap: "none" }).children(
        Text(html.span, { bold: true }).children(entry.name),
        meta,
      ),
    );
};
