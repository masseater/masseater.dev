import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { TileList } from "#/shared/mosaic/index.ts";
import { hasQuery, searchTiles } from "#/shared/search-tiles/lib/search.ts";
import type { Hit } from "#/shared/search-tiles/lib/search.ts";

/** @hime5 mosaic.tile-search.placeholder */
const PLACEHOLDER = "曲名やボカロPで探す";

/** @hime5 mosaic.tile-search.nothing */
const NOTHING = "見つかりませんでした";

type ResultsInput<Msg> = Readonly<{
  html: Html.H<Msg>;
  tiles: TileList;
  query: string;
  onChoose: (tile: number) => Msg;
}>;

const HitItem = <Msg>({
  html,
  hit,
  onChoose,
}: Readonly<{ html: Html.H<Msg>; hit: Hit; onChoose: (tile: number) => Msg }>): HtmlElement<
  Msg,
  "li"
> =>
  html.li
    .key(String(hit.tile))
    .children(
      html.button
        .attr("type", "button")
        .class("hover:bg-accent flex w-full flex-col px-3 py-2 text-left")
        .on("click", onChoose(hit.tile))
        .children(
          html.span.children(hit.name),
          html.span.class("text-muted-foreground text-xs").children(hit.artist),
        ),
    );

const hitItems = <Msg>({
  html,
  tiles,
  query,
  onChoose,
}: ResultsInput<Msg>): readonly HtmlElement<Msg, "li">[] => {
  const hits = searchTiles({ tiles, query });
  if (Array.isReadonlyArrayEmpty(hits)) {
    return [html.li.class("text-muted-foreground px-3 py-2").children(NOTHING)];
  }
  return pipe(
    hits,
    Array.map((hit) => HitItem({ html, hit, onChoose })),
  );
};

const resultsOf = <Msg>(input: ResultsInput<Msg>): readonly HtmlElement<Msg, "ul">[] => {
  if (!hasQuery(input.query)) {
    return [];
  }
  return [
    input.html.ul
      .class(
        "bg-background/95 absolute inset-x-0 top-10 flex flex-col rounded-md border py-1 text-sm shadow-lg backdrop-blur",
      )
      .attr("role", "list")
      .children(hitItems(input)),
  ];
};

/** @stability experimental */
export const TileSearch = <Msg>({
  html,
  query,
  tiles,
  onSearch,
  onChoose,
}: Readonly<{
  html: Html.H<Msg>;
  query: string;
  tiles: TileList;
  onSearch: (query: string) => Msg;
  onChoose: (tile: number) => Msg;
}>): HtmlElement<Msg, "div"> =>
  html.div.class("relative min-w-0 flex-1 sm:w-72 sm:flex-none").children(
    html.input
      .attrs({ type: "search", placeholder: PLACEHOLDER, "aria-label": PLACEHOLDER })
      .class("bg-background/90 h-9 w-full rounded-md border px-3 text-sm backdrop-blur")
      .value(query)
      .on("input", ({ value }) => onSearch(value)),
    resultsOf({ html, tiles, query, onChoose }),
  );
