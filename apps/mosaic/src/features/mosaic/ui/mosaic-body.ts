import { shown } from "@masseater.dev/plover";
import { Layer, Option } from "effect";
import { FetchHttpClient } from "effect/http";
import type { Component, View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { LoadTiles, LoadVisit } from "#/shared/mosaic/index.ts";
import type { ViewerRequestValue } from "#/shared/mosaic/index.ts";

import { MosaicLoading, MosaicStatus } from "./mosaic-loading.ts";
import type { MosaicMessageValue, ViewerStatus } from "./mosaic-message.ts";
import { MosaicStage } from "./mosaic-stage.ts";
import { overlayState, visitResult } from "./mosaic-state.ts";

/** @hime5 mosaic.mosaic-body.failed */
const FAILED = "モザイクを読み込めませんでした";

/** @hime5 mosaic.mosaic-body.data-layer @stability experimental */
export const DataLayer = Layer.mergeAll(LoadVisit.layer, LoadTiles.layer).pipe(
  Layer.provide(FetchHttpClient.layer),
);

/** @stability experimental */
export type BodyModel = Readonly<{
  status: typeof ViewerStatus.Type;
  selection: Option.Option<number>;
  arrived: boolean;
  search: string;
  request: Option.Option<ViewerRequestValue>;
  restored: number;
}>;

/** @stability experimental */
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
  Option.match(visitResult(queries.visit), {
    onNone: () => [MosaicLoading(html)],
    onSome: (result) =>
      shown(result, {
        loading: (): View.Children<MosaicMessageValue, never> => [MosaicLoading(html)],
        failed: (): View.Children<MosaicMessageValue, never> => [
          MosaicStatus({ html, message: FAILED }),
        ],
        ready: (visit) =>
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
            ready: model.status === "ready",
            request: model.request,
            restored: model.restored,
          }),
      }),
  });
