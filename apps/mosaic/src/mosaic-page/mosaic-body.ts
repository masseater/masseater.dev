import { shown } from "@masseater.dev/plover";
import { Array as Arr, Layer, Option } from "effect";
import { FetchHttpClient } from "effect/http";
import type { Component, View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { loadTilesLayer, loadVisitLayer } from "#/mosaic/index.ts";
import type { ViewerRequestValue, LoadTiles, LoadVisit } from "#/mosaic/index.ts";

import { MosaicLoading } from "./mosaic-loading.ts";
import { ViewerStatus } from "./mosaic-message.ts";
import type { MosaicMessageValue } from "./mosaic-message.ts";
import { MosaicStage } from "./mosaic-stage.ts";
import { overlayState, startedVisit } from "./mosaic-state.ts";

/**
 * @hime5 mosaic.mosaic-body.data-layer
 * @stability experimental
 */
export const DataLayer = Layer.mergeAll(loadVisitLayer, loadTilesLayer).pipe(
  Layer.provide(FetchHttpClient.layer),
);

/**
 * @hime5 mosaic.mosaic-body.body-model
 * @stability experimental
 */
export type BodyModel = Readonly<{
  status: typeof ViewerStatus.Type;
  selection: Option.Option<number>;
  arrived: boolean;
  search: string;
  request: Option.Option<ViewerRequestValue>;
  restored: number;
}>;

/**
 * @hime5 mosaic.mosaic-body.body-queries
 * @stability experimental
 */
export type BodyQueries = Readonly<{
  visit: Component.KeyedResults<typeof LoadVisit>;
  tiles: Component.KeyedResults<typeof LoadTiles>;
  chunk: Component.KeyedResults<typeof LoadTiles>;
}>;

/** @stability experimental */
export const mosaicBody = ({
  html,
  model,
  queries,
}: Readonly<{
  html: Html.H<MosaicMessageValue>;
  model: BodyModel;
  queries: BodyQueries;
}>): View.Children<MosaicMessageValue, never> =>
  Option.match(startedVisit(queries.visit), {
    onNone: () => [MosaicLoading(html)],
    onSome: (result) =>
      Arr.ensure(
        shown(html, result, (visit) =>
          MosaicStage({
            html,
            state: overlayState({
              visit,
              arrived: model.arrived,
              search: model.search,
              tiles: queries.tiles,
              chunk: queries.chunk,
              selection: model.selection,
            }),
            ready: model.status === ViewerStatus.enums.ready,
            request: model.request,
            restored: model.restored,
          }),
        ),
      ),
  });
