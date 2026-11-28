import { afterAll, beforeEach, expect, it } from "@effect/vitest";
import { makeR2 } from "@masseater.dev/d1-test";
import { eq } from "drizzle-orm";
import { Effect, Option, Schema } from "effect";

import { VideoDetailJson, publishedData } from "#/entities/catalog/index.ts";
import { fromCatalog } from "#/shared/db/index.server.ts";
import { closeDatabase, resetDatabase, withCatalog } from "#/shared/db/index.test.support.ts";
import { part, publishQueue, song, video } from "#/shared/db/index.ts";

import { publishCatalog } from "./publish.server.ts";
import { objectPath } from "./published-object.server.ts";

const pages = makeR2();

beforeEach(() =>
  Effect.runPromise(Effect.all([resetDatabase, pages.resetBucket], { concurrency: "unbounded" })),
);

afterAll(() =>
  Effect.runPromise(Effect.all([closeDatabase, pages.closeBucket], { concurrency: "unbounded" })),
);

const SETTINGS = { beaconToken: "beacon", indexable: false };

const NOTHING = 0;

const ONE_ENTITY = 1;

const PAGE_AND_JSON = 2;

const publish = pages.bucket.pipe(
  Effect.flatMap((bucket) => publishCatalog({ bucket, settings: SETTINGS })),
);

const readPage = (key: string): Effect.Effect<Option.Option<string>> =>
  pages.bucket.pipe(
    Effect.flatMap((bucket) => Effect.promise(() => bucket.get(key))),
    Effect.flatMap((found) =>
      Option.match(Option.fromNullishOr(found), {
        onNone: () => Effect.succeedNone,
        onSome: (object) => Effect.promise(() => object.text()).pipe(Effect.asSome),
      }),
    ),
  );

const addVideo = (title: string): Effect.Effect<number> =>
  withCatalog(
    fromCatalog((db) =>
      db
        .insert(video)
        .values({ title, url: `https://example.com/watch/${title}`, uploader: "投稿者" })
        .returning({ id: video.id })
        .get(),
    ),
  ).pipe(Effect.map((row) => row.id));

const queued = withCatalog(fromCatalog((db) => db.$count(publishQueue)));

const decodeVideo = Schema.decodeUnknownOption(Schema.fromJsonString(VideoDetailJson));

it.effect("登録した動画のページと JSON を書き、キューを空にする", () =>
  Effect.gen(function* publishesVideo() {
    const id = yield* addVideo("メドレー");
    const summary = yield* withCatalog(publish);
    const jsonKey = objectPath(publishedData.video(id));
    const [html, json, home, left] = yield* Effect.all(
      [readPage(`videos/${id.toString()}`), readPage(jsonKey), readPage("index.html"), queued],
      { concurrency: "unbounded" },
    );
    expect({ entities: summary.entities, left, home: Option.isSome(home) }).toStrictEqual({
      entities: ONE_ENTITY,
      left: NOTHING,
      home: true,
    });
    expect(Option.getOrThrow(html)).toContain('<meta property="og:title" content="メドレー | ');
    expect(Option.getOrThrow(html)).toContain('<meta name="robots" content="noindex">');
    expect(
      json.pipe(
        Option.flatMap(decodeVideo),
        Option.map((found) => found.title),
      ),
    ).toStrictEqual(Option.some("メドレー"));
  }),
);

it.effect("変わっていないものは書き直さない", () =>
  Effect.gen(function* skipsUnchanged() {
    const id = yield* addVideo("メドレー");
    yield* withCatalog(publish);
    yield* withCatalog(
      fromCatalog((db) =>
        db.insert(publishQueue).values({ key: `video:${id.toString()}`, expand: false }),
      ),
    );
    const again = yield* withCatalog(publish);
    expect(again.written).toBe(NOTHING);
  }),
);

it.effect("消した動画のページと JSON を消す", () =>
  Effect.gen(function* removesDeleted() {
    const id = yield* addVideo("消えるメドレー");
    yield* withCatalog(publish);
    yield* withCatalog(fromCatalog((db) => db.delete(video).where(eq(video.id, id))));
    const summary = yield* withCatalog(publish);
    const page = yield* readPage(`videos/${id.toString()}`);
    expect(summary.removed).toBe(PAGE_AND_JSON);
    expect(page).toStrictEqual(Option.none());
  }),
);

const addSongPart = (videoId: number): Effect.Effect<number, never> =>
  withCatalog(
    fromCatalog((db) =>
      db.insert(song).values({ title: "曲" }).returning({ id: song.id }).get(),
    ).pipe(
      Effect.tap((row) =>
        fromCatalog((db) => db.insert(part).values({ videoId, position: 1, songId: row.id })),
      ),
      Effect.map((row) => row.id),
    ),
  );

it.effect("曲を直すと、その曲を使う動画を次の回に回す", () =>
  Effect.gen(function* queuesDependents() {
    const videoId = yield* addVideo("メドレー");
    const songId = yield* addSongPart(videoId);
    yield* withCatalog(publish);
    yield* withCatalog(
      fromCatalog((db) => db.update(song).set({ title: "直した曲" }).where(eq(song.id, songId))),
    );
    const summary = yield* withCatalog(publish);
    const left = yield* withCatalog(
      fromCatalog((db) => db.select({ key: publishQueue.key }).from(publishQueue)),
    );
    expect({ dependents: summary.dependents, left }).toStrictEqual({
      dependents: ONE_ENTITY,
      left: [{ key: `video:${videoId.toString()}` }],
    });
  }),
);
