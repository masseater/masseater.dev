import type { Component } from "@effect/ui";
import type { Table } from "@masseater.dev/nimado";
import { Array as Arr, Layer, pipe } from "effect";
import { FetchHttpClient } from "effect/http";
import { AsyncResult } from "effect/reactivity";

import { dayRequests, hasYoutube, usableSearch } from "#/entities/ranking/index.ts";
import type { MetaValue, RankingSearch } from "#/entities/ranking/index.ts";
import { LoadDay, LoadMeta, LoadShard, LoadTable } from "#/shared/api/index.ts";
import type { DataUnavailable } from "#/shared/api/index.ts";

import type { RankingData } from "./ranking-results.ts";

/** @stability experimental */
export type RankingQueries = Readonly<{
  meta: AsyncResult.AsyncResult<MetaValue, DataUnavailable>;
  table: AsyncResult.AsyncResult<typeof Table.Type, DataUnavailable>;
  days: Component.KeyedResults<typeof LoadDay>;
  shards: Component.KeyedResults<typeof LoadShard>;
}>;

/** @stability experimental */
export const DataLayer = Layer.mergeAll(
  LoadMeta.layer,
  LoadTable.layer,
  LoadDay.layer,
  LoadShard.layer,
).pipe(Layer.provide(FetchHttpClient.layer));

/** @stability experimental */
export const dayArgs = ({
  meta,
  search,
}: Readonly<{
  meta: RankingQueries["meta"];
  search: RankingSearch;
}>): ReturnType<typeof dayRequests> => {
  if (!AsyncResult.isSuccess(meta)) {
    return [];
  }
  const youtube = hasYoutube(meta.value);
  return dayRequests({ meta: meta.value, search: usableSearch({ search, youtube }) });
};

/** @stability experimental */
export const rankingData = ({ table, days }: RankingQueries): RankingData => {
  const results = pipe(
    days,
    Arr.map(({ result }) => result),
  );
  return AsyncResult.all({ table, days: AsyncResult.all(results) });
};
