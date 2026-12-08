import { Context, Effect, Layer, Option } from "effect";

import { claudeStore } from "./claude-store.ts";
import { Claude } from "./claude.ts";
import type { StoreShape } from "./doc.ts";
import { memoryStore } from "./memory-store.ts";
import type { Seed } from "./memory-store.ts";

export class Store extends Context.Service<Store, StoreShape>()(
  "@masseater.dev/nembrook/api/store",
) {
  public static readonly memory = (seeds: readonly Seed[]): Layer.Layer<Store> =>
    Layer.effect(Store, memoryStore(seeds));

  public static readonly live = Layer.effect(
    Store,
    Effect.gen(function* store() {
      const claude = yield* Claude;
      const db = yield* claude.use("db");
      return yield* Option.match(db, {
        onNone: () => memoryStore([]),
        onSome: (found) => Effect.succeed(claudeStore(found)),
      });
    }),
  );
}
