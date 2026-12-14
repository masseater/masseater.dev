import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import type { TileList } from "#/mosaic/index.ts";
import { hasQuery, searchTiles } from "#/search-tiles/search.ts";
import type { Hit } from "#/search-tiles/search.ts";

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
> => {
  const name = verbatim(hit.name);
  const artist = verbatim(hit.artist);
  return html.li
    .key(String(hit.tile))
    .children(
      html.button
        .attr("type", "button")
        .class("hover:bg-accent flex w-full flex-col px-3 py-2 text-start")
        .on("click", onChoose(hit.tile))
        .children(
          html.span.children(name),
          html.span.class("text-muted-foreground text-xs").children(artist),
        ),
    );
};

const hitItems = <Msg>({
  html,
  tiles,
  query,
  onChoose,
}: ResultsInput<Msg>): readonly HtmlElement<Msg, "li">[] => {
  const hits = searchTiles({ tiles, query });
  if (Array.isReadonlyArrayEmpty(hits)) {
    return [html.li.class("text-muted-foreground px-3 py-2").children(messages.text("nothing"))];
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
      .attrs({
        type: "search",
        placeholder: messages.text("searchPlaceholder"),
        "aria-label": messages.text("searchPlaceholder"),
      })
      .class("bg-background/90 h-9 w-full rounded-md border px-3 text-sm backdrop-blur")
      .value(query)
      .on("input", ({ value }) => onSearch(value)),
    resultsOf({ html, tiles, query, onChoose }),
  );
