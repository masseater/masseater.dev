import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { TileCard } from "#/inspect-tile/index.ts";
import { tileCrop } from "#/mosaic/index.ts";
import type { TileList, Visit } from "#/mosaic/index.ts";
import { TileSearch } from "#/search-tiles/index.ts";
import { MosaicActions } from "#/share-mosaic/index.ts";
import { MosaicSwitcher } from "#/switch-mosaic/index.ts";

import { MosaicMessage } from "./mosaic-message.ts";
import type { MosaicMessageValue } from "./mosaic-message.ts";

/**
 * @hime5 mosaic.mosaic-overlay.overlay-state
 * @stability experimental
 */
export type OverlayState = Readonly<{
  visit: Visit;
  arrived: boolean;
  search: string;
  tiles: TileList;
  selected: Option.Option<{ readonly index: number; readonly tile: TileList[number] }>;
}>;

const Toolbar = ({
  html,
  visit,
  search,
  tiles,
}: Readonly<
  { html: Html.H<MosaicMessageValue> } & Pick<OverlayState, "visit" | "search" | "tiles">
>): HtmlElement<MosaicMessageValue, "header"> =>
  html.header
    .class(
      "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-6 absolute inset-x-4 top-4 flex justify-end gap-2 duration-700 ease-out",
    )
    .children(
      MosaicActions({ html, slug: visit.slug, seed: visit.seed }),
      TileSearch({
        html,
        query: search,
        tiles,
        onSearch: (query) => MosaicMessage.Searched({ query }),
        onChoose: (tile) => MosaicMessage.ChoseHit({ tile }),
      }),
    );

const SelectedCard = ({
  html,
  visit,
  selected,
}: Readonly<
  { html: Html.H<MosaicMessageValue> } & Pick<OverlayState, "visit" | "selected">
>): View.Children<MosaicMessageValue, never> =>
  pipe(
    selected,
    Option.flatMap(({ index, tile }) =>
      Option.map(tileCrop({ visit, index }), (crop) =>
        TileCard({ html, tile, crop, onClose: MosaicMessage.ClosedTile() }),
      ),
    ),
    Option.toArray,
  );

/** @stability experimental */
export const MosaicOverlay = ({
  html,
  state,
}: Readonly<{ html: Html.H<MosaicMessageValue>; state: OverlayState }>): View.Children<
  MosaicMessageValue,
  never
> => {
  const card = SelectedCard({ html, visit: state.visit, selected: state.selected });
  if (!state.arrived) {
    return card;
  }
  return [
    Toolbar({ html, visit: state.visit, search: state.search, tiles: state.tiles }),
    MosaicSwitcher({ html, slug: state.visit.slug }),
    ...card,
  ];
};
