import { expect, layer } from "@effect/vitest";
import { Effect, Layer, Option, Stream, Struct } from "effect";
import { Query } from "effect/ui";

import { Store, claudeLayer, storeLive } from "#/api/index.ts";

import type { Block, Work } from "./docs.ts";
import { WatchWork, watchWorkLayer } from "./watch-work.ts";

/** @hime5 nembrook.watch-work.test.first */
const FIRST: Block = {
  id: "a",
  layer: 0,
  song: "first",
  srcBar: 8,
  bars: 4,
  at: 0,
  shift: 0,
};

/** @hime5 nembrook.watch-work.test.second */
const SECOND: Block = {
  id: "b",
  layer: 0,
  song: "raised",
  srcBar: 8,
  bars: 4,
  at: 4,
  shift: -3,
};

/** @hime5 nembrook.watch-work.test.work */
const work: Work = {
  blocks: [FIRST, SECOND],
  joins: [],
  ideas: [],
  releases: [],
  requests: [],
};

/** @hime5 nembrook.watch-work.test.seeds */
const SEEDS = [
  { path: "projects/p/blocks", id: FIRST.id, data: Struct.omit(FIRST, ["id"]) },
  { path: "projects/p/blocks", id: "broken", data: { song: 5 } },
  { path: "projects/other/blocks", id: "z", data: Struct.omit(FIRST, ["id"]) },
];

/** @hime5 nembrook.watch-work.test.seed-store */
const seedStore = Effect.gen(function* seed() {
  const store = yield* Store;
  yield* Effect.forEach(SEEDS, (entry) => store.set(entry), { concurrency: 1, discard: true });
});

/** @hime5 nembrook.watch-work.test.seeded-store */
const seededStore = Layer.effectDiscard(seedStore).pipe(
  Layer.provideMerge(storeLive),
  Layer.provide(claudeLayer),
);

/** @hime5 nembrook.watch-work.test.watched */
const watched = watchWorkLayer.pipe(Layer.provide(seededStore));

/** @hime5 nembrook.watch-work.test.stored */
const stored = Layer.mergeAll(watched, Query.layer());

layer(stored)("the work of a project", (it) => {
  it.effect("holds its own documents and leaves out the ones it cannot read", () =>
    Effect.gen(function* body() {
      const watch = yield* WatchWork;
      const head = yield* watch({ project: "p" }).pipe(Stream.runHead);

      expect(Option.getOrUndefined(head)).toStrictEqual({ ...work, blocks: [FIRST] });
    }),
  );
});
