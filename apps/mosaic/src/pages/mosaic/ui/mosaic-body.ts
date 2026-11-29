import type { Component, View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import { Layer } from "effect";
import type { Option } from "effect";
import { FetchHttpClient } from "effect/http";
import { AsyncResult } from "effect/reactivity";

import { LoadTiles, LoadVisit } from "#/entities/mosaic/index.ts";
import type { ViewerRequestValue } from "#/entities/mosaic/index.ts";

import { MosaicLoading, MosaicStatus } from "./mosaic-loading.ts";
import type { MosaicMessageValue, ViewerStatus } from "./mosaic-message.ts";
import { MosaicStage } from "./mosaic-stage.ts";
import { overlayState, visitResult } from "./mosaic-state.ts";

const FAILED = "モザイクを読み込めませんでした";

/** @stability experimental */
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
  AsyncResult.match(visitResult(queries.visit), {
    onInitial: () => [MosaicLoading(html)],
    onFailure: () => [MosaicStatus({ html, message: FAILED })],
    onSuccess: ({ value }) =>
      MosaicStage({
        html,
        state: overlayState({
          visit: value,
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
  });
