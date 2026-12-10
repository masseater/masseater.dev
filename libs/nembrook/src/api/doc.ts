import type { Effect, Stream } from "effect";

import type { Fields } from "./claude.ts";

/** @hime5 nembrook.api.doc */
export interface Doc {
  readonly id: string;
  readonly data: unknown;
}

/** @hime5 nembrook.api.doc.doc-place */
export interface DocPlace {
  readonly path: string;
  readonly id: string;
}

/** @hime5 nembrook.api.doc.store-shape */
export interface StoreShape {
  readonly watch: (path: string) => Stream.Stream<readonly Doc[]>;
  readonly add: (
    entry: Readonly<{ path: string; prefix: string; data: Fields }>,
  ) => Effect.Effect<string>;
  readonly set: (entry: DocPlace & Readonly<{ data: Fields }>) => Effect.Effect<void>;
  readonly update: (entry: DocPlace & Readonly<{ data: Fields }>) => Effect.Effect<void>;
  readonly remove: (entry: DocPlace) => Effect.Effect<void>;
}
