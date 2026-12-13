import type { Table } from "@masseater.dev/nimado";
import { settled, together } from "@masseater.dev/plover";
import { Array as Arr, Layer, Option, pipe } from "effect";
import { FetchHttpClient } from "effect/http";
import type { AsyncResult } from "effect/reactivity";
import type { Component } from "effect/ui";

import { loadDayLayer, loadMetaLayer, loadShardLayer, loadTableLayer } from "#/api/index.ts";
import type { DataUnavailable, LoadDay, LoadShard } from "#/api/index.ts";
import { dayRequests, hasYoutube, usableSearch } from "#/ranking/index.ts";
import type { MetaValue, RankingSearch } from "#/ranking/index.ts";

import type { RankingData } from "./ranking-results.ts";

/**
 * @hime5 nimado.ranking-data.ranking-queries
 * @stability experimental
 */
export type RankingQueries = Readonly<{
  meta: AsyncResult.AsyncResult<MetaValue, DataUnavailable>;
  table: AsyncResult.AsyncResult<typeof Table.Type, DataUnavailable>;
  days: Component.KeyedResults<typeof LoadDay>;
  shards: Component.KeyedResults<typeof LoadShard>;
}>;

/**
 * @hime5 nimado.ranking-data.data-layer
 * @stability experimental
 */
export const DataLayer = Layer.mergeAll(
  loadMetaLayer,
  loadTableLayer,
  loadDayLayer,
  loadShardLayer,
).pipe(Layer.provide(FetchHttpClient.layer));

/** @stability experimental */
export const dayArgs = ({
  meta,
  search,
}: Readonly<{
  meta: RankingQueries["meta"];
  search: RankingSearch;
}>): ReturnType<typeof dayRequests> =>
  settled(meta).pipe(
    Option.match({
      onNone: () => [],
      onSome: (value) =>
        dayRequests({
          meta: value,
          search: usableSearch({ search, youtube: hasYoutube(value) }),
        }),
    }),
  );

/** @stability experimental */
export const rankingData = ({ table, days }: RankingQueries): RankingData => {
  const results = pipe(
    days,
    Arr.map(({ result }) => result),
  );
  return together({ table, days: together(results) });
};
