import { List } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Tile } from "@thumb-mosaic/mosaic";
import { Array, Order, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { CreditItem } from "./credit-item.ts";

/** @stability experimental */
export type Entry = typeof Tile.Type;

/** @hime5 mosaic.credits-list.collator */
const collator = new Intl.Collator("ja-JP");

/** @hime5 mosaic.credits-list.same */
const SAME = 0;

/** @hime5 mosaic.credits-list.artist */
const ARTIST = 2;

/** @hime5 mosaic.credits-list.name */
const NAME = 1;

const japanese = Order.make<string>((left, right) =>
  Order.Number(collator.compare(left, right), SAME),
);

const byArtistThenName = Order.combine(
  Order.mapInput(japanese, (entry: Entry) => entry[ARTIST]),
  Order.mapInput(japanese, (entry: Entry) => entry[NAME]),
);

/** @stability experimental */
export const CreditsList = <Msg>({
  html,
  tiles,
}: Readonly<{ html: Html.H<Msg>; tiles: readonly Entry[] }>): HtmlElement<Msg, "ol"> =>
  List(html.ol, { divided: true, gap: "sm" })
    .attrs({ role: "list" })
    .children(
      pipe(
        Array.sort(tiles, byArtistThenName),
        Array.map((tile) => CreditItem({ html, tile })),
      ),
    );
