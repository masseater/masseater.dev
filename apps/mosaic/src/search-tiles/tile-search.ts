import { verbatim } from "@masseater.dev/plover";
import { Button, Input, List, Scroller, Stack, Surface, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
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
      Button(html, { variant: "ghost", wide: true, onPress: onChoose(hit.tile) }).children(
        Stack(html.span, { gap: "none" }).children(
          html.span.children(name),
          Text(html.span, { size: "xs", quiet: true }).children(artist),
        ),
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
    return [Text(html.li, { quiet: true }).children(messages.text("nothing"))];
  }
  return pipe(
    hits,
    Array.map((hit) => HitItem({ html, hit, onChoose })),
  );
};

const resultsOf = <Msg>(input: ResultsInput<Msg>): readonly HtmlElement<Msg, "div">[] => {
  if (!hasQuery(input.query)) {
    return [];
  }
  return [
    Text(Scroller(Surface(input.html.div, { padding: "xs" }), { maxHeight: "md" }), {
      size: "sm",
    }).children(List(input.html.ul, { gap: "none" }).children(hitItems(input))),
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
  Stack(html.div, { gap: "xs" }).children(
    Input(html, { props: { value: query }, onUpdate: ({ value }) => onSearch(value) }).attrs({
      type: "search",
      placeholder: messages.text("searchPlaceholder"),
      "aria-label": messages.text("searchPlaceholder"),
    }),
    resultsOf({ html, tiles, query, onChoose }),
  );
