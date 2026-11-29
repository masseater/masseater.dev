import { Context, Effect, Layer, Option } from "effect";
import type { Stream } from "effect";

import { claudeStore } from "./claude-store.ts";
import { Claude } from "./claude.ts";
import type { Fields } from "./claude.ts";
import { memoryStore } from "./memory-store.ts";
import type { Seed } from "./memory-store.ts";

export interface Doc {
  readonly id: string;
  readonly data: unknown;
}

export interface DocPlace {
  readonly path: string;
  readonly id: string;
}

export interface StoreShape {
  readonly watch: (path: string) => Stream.Stream<readonly Doc[]>;
  readonly add: (
    entry: Readonly<{ path: string; prefix: string; data: Fields }>,
  ) => Effect.Effect<string>;
  readonly set: (entry: DocPlace & Readonly<{ data: Fields }>) => Effect.Effect<void>;
  readonly update: (entry: DocPlace & Readonly<{ data: Fields }>) => Effect.Effect<void>;
  readonly remove: (entry: DocPlace) => Effect.Effect<void>;
}

export class Store extends Context.Service<Store, StoreShape>()(
  "@masseater.dev/nembrook/shared/api/store",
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
