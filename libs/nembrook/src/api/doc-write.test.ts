import { expect, layer } from "@effect/vitest";
import { Effect, Option, Stream, String as Str, Layer } from "effect";

import { Write, applyWrites } from "./doc-write.ts";
import type { Doc } from "./doc.ts";
import type { Seed } from "./memory-store.ts";
import { memoryStore } from "./memory-store.ts";
import { Store } from "./store.ts";

const storeMemory = (seeds: readonly Seed[]): Layer.Layer<Store> =>
  Layer.effect(Store, memoryStore(seeds));

/** @hime5 nembrook.doc-write.test.path */
const PATH = "projects/p/blocks";

/** @hime5 nembrook.doc-write.test.seeds */
const SEEDS = [
  { path: PATH, id: "a", data: { at: 0, bars: 4 } },
  { path: "projects/other/blocks", id: "z", data: { at: 0, bars: 2 } },
];

/** @hime5 nembrook.doc-write.test.stored */
const stored = Effect.gen(function* read() {
  const store = yield* Store;
  const head = yield* store.watch(PATH).pipe(Stream.runHead);
  return Option.getOrElse(head, (): readonly Doc[] => []);
});

layer(storeMemory(SEEDS))("writes to the documents of a folder", (it) => {
  it.effect("merges an update into the stored document and stamps what it adds", () =>
    Effect.gen(function* body() {
      const store = yield* Store;
      const writes = [
        Write.Update({ path: PATH, id: "a", data: { bars: 8 } }),
        Write.Add({ path: PATH, prefix: "b", data: { at: 4 } }),
      ];
      const { ids } = yield* applyWrites({ store, writes });
      const docs = yield* stored;

      const [firstId, secondId] = ids;

      expect(ids).toHaveLength(writes.length);
      expect(firstId).toBe("a");
      expect(Str.startsWith("b")(secondId ?? "")).toBe(true);
      expect(docs).toMatchObject([
        { id: "a", data: { at: 0, bars: 8 } },
        { data: { at: 4, created: "1970-01-01T00:00:00.000Z" } },
      ]);
    }),
  );
});

layer(storeMemory(SEEDS))("a document that is set or removed", (it) => {
  it.effect("is replaced whole, then gone", () =>
    Effect.gen(function* body() {
      const store = yield* Store;
      yield* applyWrites({ store, writes: [Write.Set({ path: PATH, id: "a", data: { at: 2 } })] });
      const replaced = yield* stored;
      yield* applyWrites({ store, writes: [Write.Remove({ path: PATH, id: "a" })] });
      const emptied = yield* stored;

      expect(replaced).toStrictEqual([{ id: "a", data: { at: 2 } }]);
      expect(emptied).toStrictEqual([]);
    }),
  );
});
