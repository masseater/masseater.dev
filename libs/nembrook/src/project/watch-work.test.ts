import { expect, layer } from "@effect/vitest";
import { Effect, Layer, Option, Stream, Struct } from "effect";
import { Query } from "effect/ui";

import { storeMemory } from "#/api/index.test.support.ts";
import { FIRST, work } from "#/project/sample.test.support.ts";

import { WatchWork, watchWorkLayer } from "./watch-work.ts";

/** @hime5 nembrook.watch-work.test.seeds */
const SEEDS = [
  { path: "projects/p/blocks", id: FIRST.id, data: Struct.omit(FIRST, ["id"]) },
  { path: "projects/p/blocks", id: "broken", data: { song: 5 } },
  { path: "projects/other/blocks", id: "z", data: Struct.omit(FIRST, ["id"]) },
];

/** @hime5 nembrook.watch-work.test.watched */
const watched = watchWorkLayer.pipe(Layer.provide(storeMemory(SEEDS)));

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
