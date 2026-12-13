import { withHttpClient } from "@masseater.dev/effect-ui";
import { Shard, shardPath } from "@masseater.dev/nimado";
import { Schema } from "effect";
import { Query } from "effect/ui";

import { DataUnavailable } from "./data-unavailable.ts";
import { STALE_TIME, loadJson } from "./load-json.ts";

/** @stability experimental */
export class LoadShard extends Query.Service<LoadShard>()("nimado/LoadShard", {
  args: { shard: Schema.Int },
  success: Shard,
  error: DataUnavailable,
  staleTime: STALE_TIME,
}) {}

/**
 * @hime5 nimado.load-shard.load-shard-layer
 * @stability experimental
 */
export const loadShardLayer = LoadShard.toLayer(
  withHttpClient(({ shard }: Readonly<{ shard: number }>) => loadJson(Shard)(shardPath(shard))),
);
