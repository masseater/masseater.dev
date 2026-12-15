import type { LocalizedText } from "@masseater.dev/plover";
import { Cluster, Grid, Stack, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { SongDetail } from "#/catalog-views/index.ts";
import { messages } from "#/messages.ts";
import { SongLink } from "#/song/index.ts";
import { PillItem, Titled, TitledWhenAny } from "#/ui/index.ts";

/** @stability experimental */
export type Neighbors = SongDetail["neighbors"];

type Counted = Neighbors["before"][number];

const chip = <Msg>(html: Html.H<Msg>, { id, title, count }: Counted): HtmlElement<Msg, "li"> =>
  PillItem(html)
    .key(id.toString())
    .children(
      SongLink(html, { id, title }),
      Text(html.span, { quiet: true, size: "sm", numeric: true }).children(
        messages.text("times", { count }),
      ),
    );

const chips = <Msg>(
  html: Html.H<Msg>,
  { label, neighbors }: Readonly<{ label: LocalizedText; neighbors: readonly Counted[] }>,
): HtmlElement<Msg, "div"> => {
  const items = pipe(
    neighbors,
    Arr.map((neighbor) => chip(html, neighbor)),
  );
  const empty = pipe(
    Option.liftPredicate(neighbors, Arr.isReadonlyArrayEmpty),
    Option.map(() =>
      Text(html.p, { quiet: true, size: "sm" }).children(messages.text("neighborsEmpty")),
    ),
    Option.toArray,
  );
  return Stack(html.div, { gap: "sm" }).children(
    Text(html.p, { quiet: true, size: "sm", bold: true }).children(label),
    Cluster(html.ul, { gap: "sm" }).attr("role", "list").children(items),
    empty,
  );
};

/** @stability experimental */
export const AdjacentSongs = <Msg>(
  html: Html.H<Msg>,
  neighbors: Neighbors,
): HtmlElement<Msg, "section"> => {
  const counted = messages.text("countedFrom", { count: neighbors.orderedVideos });
  const sides = Grid(html.div, { columns: 2, gap: "lg" }).children(
    chips(html, { label: messages.text("before"), neighbors: neighbors.before }),
    chips(html, { label: messages.text("after"), neighbors: neighbors.after }),
  );
  return Titled(
    html,
    { title: messages.text("songAdjacent") },
    Stack(html.div, { gap: "md" }).children(
      Text(html.p, { quiet: true, size: "sm" }).children(counted),
      sides,
    ),
  );
};

/** @stability experimental */
export const LayeredSongs = <Msg>(
  html: Html.H<Msg>,
  neighbors: Neighbors,
): readonly HtmlElement<Msg, "section">[] =>
  TitledWhenAny(html, {
    title: messages.text("songLayered"),
    items: neighbors.layered,
    content: (layered) =>
      chips(html, { label: messages.text("songLayeredLabel"), neighbors: layered }),
  });
