import { expect, it } from "@effect/vitest";
import { Array as Arr, Effect, pipe } from "effect";

import { fromCatalog } from "#/shared/db/index.server.ts";
import { seedCatalog, withCatalog } from "#/shared/db/index.test.support.ts";
import { video } from "#/shared/db/index.ts";

import { pickMedleys } from "./pickup.server.ts";

const DRAWN = 2;

const MANY = 100;

const distinctIds = (rows: readonly Readonly<{ id: number }>[]): number =>
  pipe(
    rows,
    Arr.map(({ id }) => id),
    Arr.dedupe,
    Arr.length,
  );

const addCollab = fromCatalog((db) =>
  db
    .insert(video)
    .values({ title: "合作", kind: "collab", url: "https://example.com/watch/collab" }),
);

it.effect("メドレーを違うものから引き、カードに要る項目を返す", () =>
  Effect.gen(function* drawsDistinctMedleys() {
    yield* seedCatalog;
    const videos = yield* pickMedleys(DRAWN);

    expect(distinctIds(videos)).toBe(DRAWN);
    expect(
      pipe(
        videos,
        Arr.map(({ uploader }) => uploader),
      ),
    ).toStrictEqual(["投稿者", "投稿者"]);
  }).pipe(withCatalog),
);

it.effect("メドレー以外は引かない", () =>
  Effect.gen(function* drawsMedleysOnly() {
    yield* seedCatalog;
    yield* addCollab;
    const videos = yield* pickMedleys(MANY);

    expect(
      pipe(
        videos,
        Arr.map(({ kind }) => kind),
        Arr.dedupe,
      ),
    ).toStrictEqual(["medley"]);
  }).pipe(withCatalog),
);
