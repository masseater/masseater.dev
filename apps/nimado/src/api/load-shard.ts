import { SHARD_SIZE, Shard, shardPath } from "@masseater.dev/nimado";
import { Access, Query, withHttpClient } from "@masseater.dev/plover";
import { Schema } from "effect";

import { DataUnavailable } from "./data-unavailable.ts";
import { STALE_TIME, loadJson } from "./load-json.ts";

/** @stability experimental */
export class LoadShard extends Query.Service<LoadShard>()({
  access: Access.public,
  args: { shard: Schema.Int },
  success: Shard,
  maxItems: SHARD_SIZE,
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
