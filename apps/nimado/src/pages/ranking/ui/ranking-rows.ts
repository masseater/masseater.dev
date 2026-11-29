import type { Component } from "@effect/ui";
import { shardOf } from "@masseater.dev/nimado";
import { Array as Arr, Option, pipe } from "effect";
import { AsyncResult } from "effect/reactivity";

import type { LoadShard } from "#/shared/api/index.ts";

import type { SongRowsOf } from "./ranking-list.ts";
import { RankingMessage } from "./ranking-message.ts";

/** @stability experimental */
export const rankingRows = ({
  expanded,
  shards,
}: Readonly<{
  expanded: readonly number[];
  shards: Component.KeyedResults<typeof LoadShard>;
}>): SongRowsOf<typeof RankingMessage.Type> => ({
  isOpen: (id: number): boolean => Arr.contains(expanded, id),
  songOf: (id: number): ReturnType<SongRowsOf<typeof RankingMessage.Type>["songOf"]> =>
    pipe(
      shards.get({ shard: shardOf(id) }),
      Option.flatMap(({ result }) => AsyncResult.value(result)),
      Option.flatMap(Arr.findFirst((detail) => detail.id === id)),
    ),
  onToggle: (id: number): typeof RankingMessage.Type => RankingMessage.ToggledSong({ id }),
});
