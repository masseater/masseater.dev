import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { SongDetail } from "#/shared/catalog-views/index.ts";
import { SongLink } from "#/shared/song/index.ts";
import { PillItem, Titled, TitledWhenAny } from "#/shared/ui/index.ts";

/** @hime5 med-db.song-neighbors.adjacent */
const ADJACENT = "この曲の前後で使われている曲";

/** @hime5 med-db.song-neighbors.layered */
const LAYERED = "重ねて使われている曲";

/** @hime5 med-db.song-neighbors.layered-label */
const LAYERED_LABEL = "同じ時間に流れている曲";

/** @hime5 med-db.song-neighbors.empty */
const EMPTY = "まだありません";

/** @stability experimental */
export type Neighbors = SongDetail["neighbors"];

type Counted = Neighbors["before"][number];

const chip = <Msg>(html: Html.H<Msg>, { id, title, count }: Counted): HtmlElement<Msg, "li"> =>
  PillItem(html)
    .key(id.toString())
    .children(
      SongLink(html, { id, title }),
      html.span
        .class("text-muted-foreground ml-2 text-sm tabular-nums")
        .children(`×${count.toString()}`),
    );

const chips = <Msg>(
  html: Html.H<Msg>,
  { label, neighbors }: Readonly<{ label: string; neighbors: readonly Counted[] }>,
): HtmlElement<Msg, "div"> => {
  const items = pipe(
    neighbors,
    Arr.map((neighbor) => chip(html, neighbor)),
  );
  const empty = pipe(
    Option.liftPredicate(neighbors, Arr.isReadonlyArrayEmpty),
    Option.map(() => html.p.class("text-muted-foreground text-sm").children(EMPTY)),
    Option.toArray,
  );
  return html.div
    .class("flex flex-col gap-2")
    .children(
      html.h3.class("text-muted-foreground text-sm font-bold").children(label),
      html.ul.class("flex flex-wrap gap-2").attr("role", "list").children(items),
      empty,
    );
};

/** @stability experimental */
export const AdjacentSongs = <Msg>(
  html: Html.H<Msg>,
  neighbors: Neighbors,
): HtmlElement<Msg, "section"> => {
  const counted = `曲順が分かるメドレー ${neighbors.orderedVideos.toString()} 本から数えています。`;
  const sides = html.div
    .class("grid gap-6 sm:grid-cols-2")
    .children(
      chips(html, { label: "直前", neighbors: neighbors.before }),
      chips(html, { label: "直後", neighbors: neighbors.after }),
    );
  return Titled(
    html,
    { title: ADJACENT },
    html.div
      .class("flex flex-col gap-4")
      .children(html.p.class("text-muted-foreground text-sm").children(counted), sides),
  );
};

/** @stability experimental */
export const LayeredSongs = <Msg>(
  html: Html.H<Msg>,
  neighbors: Neighbors,
): readonly HtmlElement<Msg, "section">[] =>
  TitledWhenAny(html, {
    title: LAYERED,
    items: neighbors.layered,
    content: (layered) => chips(html, { label: LAYERED_LABEL, neighbors: layered }),
  });
