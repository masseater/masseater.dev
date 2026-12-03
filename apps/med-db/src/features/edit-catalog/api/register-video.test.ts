import { expect, it } from "@effect/vitest";
import { Effect, pipe, Array as Arr } from "effect";

import { fromCatalog } from "#/shared/db/index.server.ts";
import { resetDatabase, withCatalog } from "#/shared/db/index.test.support.ts";
import { part, partStaff, video } from "#/shared/db/index.ts";

import { registerVideo } from "./register-video.server.ts";

const MEDLEY = { title: "テストメドレー", url: "https://www.nicovideo.jp/watch/sm100" };

const PARTS = [
  { songTitle: "曲 A", label: "イントロ", audioStaff: ["音声さん"], videoStaff: ["映像さん"] },
  { songTitle: "曲 B", label: "サビ", audioStaff: ["音声さん"] },
];

const COUNT = 2;

const names = (found: readonly Readonly<{ entry: string; name: string }>[]): readonly string[] =>
  pipe(
    found,
    Arr.map(({ entry, name }) => `${entry}:${name}`),
  );

it.effect("名前から曲と人をつなぎ、作ったものと既存のものを分けて返す", () =>
  Effect.gen(function* matchesByName() {
    yield* resetDatabase;
    const first = yield* registerVideo({ ...MEDLEY, parts: PARTS });
    const second = yield* registerVideo({ ...MEDLEY, parts: PARTS });

    expect(names(first.created)).toStrictEqual([
      "song:曲 A",
      "person:音声さん",
      "person:映像さん",
      "song:曲 B",
    ]);
    expect(first.matched).toStrictEqual([]);
    expect(second.created).toStrictEqual([]);
    expect(names(second.matched)).toStrictEqual(names(first.created));
    expect(second.video.id).toBe(first.video.id);
  }).pipe(withCatalog),
);

it.effect("同じ動画をもう一度登録しても、動画もパートも増えない", () =>
  Effect.gen(function* isIdempotent() {
    yield* resetDatabase;
    yield* registerVideo({ ...MEDLEY, parts: PARTS });
    yield* registerVideo({ ...MEDLEY, title: "題を直した", parts: PARTS });
    const videos = yield* fromCatalog((db) => db.select({ title: video.title }).from(video).all());
    const parts = yield* fromCatalog((db) => db.select({ id: part.id }).from(part).all());

    expect(videos).toStrictEqual([{ title: "題を直した" }]);
    expect(parts).toHaveLength(COUNT);
  }).pipe(withCatalog),
);

it.effect("引用された URL 未登録の動画は、後から本物の動画として登録すると同じ行になる", () =>
  Effect.gen(function* adoptsStub() {
    yield* resetDatabase;
    const quoting = yield* registerVideo({
      ...MEDLEY,
      parts: [{ refVideoTitle: "元のメドレー" }],
    });
    const stub = yield* pipe(
      quoting.created,
      Arr.findFirst(({ entry }) => entry === "video"),
      Effect.fromOption,
    );
    const original = yield* registerVideo({
      title: "元のメドレー",
      url: "https://www.nicovideo.jp/watch/sm200",
      parts: [],
    });

    expect(original.video.id).toBe(stub.id);
  }).pipe(withCatalog),
);

it.effect("append を付けると既存のパートの後ろに足し、置き換えない", () =>
  Effect.gen(function* appendsAfterExisting() {
    yield* resetDatabase;
    yield* registerVideo({ ...MEDLEY, parts: PARTS });
    yield* registerVideo({ ...MEDLEY, parts: [{ songTitle: "曲 C" }], append: true });
    const parts = yield* fromCatalog((db) =>
      db.select({ position: part.position }).from(part).orderBy(part.position).all(),
    );

    expect(parts).toStrictEqual([{ position: 1 }, { position: 2 }, { position: 3 }]);
  }).pipe(withCatalog),
);

it.effect("staff は役割を分けない担当者として other で結ぶ", () =>
  Effect.gen(function* linksOtherStaff() {
    yield* resetDatabase;
    yield* registerVideo({ ...MEDLEY, parts: [{ songTitle: "曲 A", staff: ["担当さん"] }] });
    const roles = yield* fromCatalog((db) =>
      db.select({ role: partStaff.role }).from(partStaff).all(),
    );

    expect(roles).toStrictEqual([{ role: "other" }]);
  }).pipe(withCatalog),
);
