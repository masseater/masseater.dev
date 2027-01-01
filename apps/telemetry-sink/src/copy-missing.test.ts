import { expect, it } from "@effect/vitest";
import { makeR2 } from "@r_masseater/kelvorin";
import { Array as Arr, Effect, pipe } from "effect";

import { copyMissing } from "./copy-missing.ts";

/** @hime5 telemetry-sink.copy-missing.test.before */
const before = makeR2();

/** @hime5 telemetry-sink.copy-missing.test.after */
const after = makeR2();

it.live("copies what the new bucket lacks and keeps what it already holds", () =>
  Effect.gen(function* copiesMissing() {
    const from = yield* before.bucket;
    const to = yield* after.bucket;
    yield* Effect.promise(() => from.put("batches/old.json", "old"));
    yield* Effect.promise(() => from.put("batches/both.json", "stale"));
    yield* Effect.promise(() => to.put("batches/both.json", "fresh one"));

    yield* copyMissing({ from, to });

    const kept = yield* Effect.promise(() => to.list());
    const sizes = pipe(
      kept.objects,
      Arr.map(({ key, size }) => [key, size]),
    );

    expect(sizes).toStrictEqual([
      ["batches/both.json", "fresh one".length],
      ["batches/old.json", "old".length],
    ]);
  }),
);
