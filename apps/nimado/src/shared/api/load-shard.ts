import { Query } from "@effect/ui";
import { Shard, shardPath } from "@masseater.dev/nimado";
import { Schema } from "effect";

import { DataUnavailable } from "./data-unavailable.ts";
import { STALE_TIME, loadJson, withClient } from "./load-json.ts";

/** @stability experimental */
export class LoadShard extends Query.Service<LoadShard>()("nimado/LoadShard", {
  args: { shard: Schema.Int },
  success: Shard,
  error: DataUnavailable,
  staleTime: STALE_TIME,
}) {
  public static readonly layer = this.toLayer(
    withClient(({ shard }: Readonly<{ shard: number }>) => loadJson(Shard)(shardPath(shard))),
  );
}
