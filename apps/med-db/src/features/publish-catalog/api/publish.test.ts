import { beforeEach, expect, it } from "@effect/vitest";
import { makeR2 } from "@masseater.dev/d1-test";
import { eq } from "drizzle-orm";
import { Array as Arr, Boolean as Bool, Effect, Option, String as Str, pipe } from "effect";

import { fromCatalog } from "#/shared/db/index.server.ts";
import { resetDatabase, withCatalog } from "#/shared/db/index.test.support.ts";
import { part, publishQueue, song, video } from "#/shared/db/index.ts";

import { publishCatalog } from "./publish.server.ts";
import type { PageServer } from "./render-page.server.ts";

const pages = makeR2();

const rendered: string[] = [];

const SHELL = '<script src="/assets/app-1.js"></script>';

const shells: string[] = [SHELL];

const STYLE = '<link rel="stylesheet" href="/assets/index-1.css">';

const FONT = "/assets/font-1.woff2";

const assetBody = (pathname: string): string =>
  Bool.match(Str.endsWith(".css")(pathname), {
    onTrue: () => `@font-face{src:url(${FONT})}`,
    onFalse: () => `asset ${pathname}`,
  });

const web: PageServer = {
  fetch: (request) => {
    const { pathname } = new URL(request.url);
    rendered.push(pathname);
    if (Str.startsWith("/assets/")(pathname)) {
      return Promise.resolve(
        new Response(assetBody(pathname), { headers: { "content-type": "text/css" } }),
      );
    }
    const body = `<!doctype html><html><head>${Arr.join(shells, "")}<title>${pathname}</title></head></html>`;
    return Promise.resolve(new Response(body, { headers: { "content-type": "text/html" } }));
  },
};

const NOTHING = 0;

const ONE_SHELL = 1;

beforeEach(() =>
  Effect.runPromise(
    Effect.all([resetDatabase, pages.resetBucket], { concurrency: "unbounded" }).pipe(
      Effect.tap(() => Effect.sync(() => rendered.splice(NOTHING))),
      Effect.tap(() => Effect.sync(() => shells.splice(NOTHING, shells.length, SHELL))),
    ),
  ),
);

const ONE_ENTITY = 1;

const publish = pages.bucket.pipe(Effect.flatMap((bucket) => publishCatalog({ bucket, web })));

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

it.effect("登録した動画のページを plover の描画で書き、キューを空にする", () =>
  Effect.gen(function* publishesVideo() {
    const id = yield* addVideo("メドレー");
    const summary = yield* withCatalog(publish);
    const [html, home, list, left] = yield* Effect.all(
      [readPage(`videos/${id.toString()}`), readPage("index.html"), readPage("videos"), queued],
      { concurrency: "unbounded" },
    );

    expect({
      entities: summary.entities,
      left,
      home: Option.isSome(home),
      list: Option.isSome(list),
    }).toStrictEqual({ entities: ONE_ENTITY, left: NOTHING, home: true, list: true });
    expect(Option.getOrThrow(html)).toContain(`<title>/videos/${id.toString()}</title>`);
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

it.effect("消した動画のページを消す", () =>
  Effect.gen(function* removesDeleted() {
    const id = yield* addVideo("消えるメドレー");
    yield* withCatalog(publish);
    yield* withCatalog(fromCatalog((db) => db.delete(video).where(eq(video.id, id))));
    const summary = yield* withCatalog(publish);
    const page = yield* readPage(`videos/${id.toString()}`);

    expect({ removed: summary.removed, page }).toStrictEqual({
      removed: ONE_ENTITY,
      page: Option.none(),
    });
  }),
);

it.effect("何も変わっていない回はトップだけを描く", () =>
  Effect.gen(function* rendersHomeOnly() {
    yield* withCatalog(publish);
    rendered.splice(NOTHING);
    yield* withCatalog(publish);

    expect(rendered).toStrictEqual(["/"]);
  }),
);

it.effect("編集の無い回は一覧を描き直さない", () =>
  Effect.gen(function* skipsListsWithoutEdits() {
    const id = yield* addVideo("メドレー");
    yield* withCatalog(publish);
    yield* withCatalog(
      fromCatalog((db) =>
        db.insert(publishQueue).values({ key: `video:${id.toString()}`, expand: false }),
      ),
    );
    rendered.splice(NOTHING);
    yield* withCatalog(publish);

    expect(rendered).toStrictEqual(["/", `/videos/${id.toString()}`]);
  }),
);

it.effect("全ページに入るタグが変わった回は、資産が同じでもすべてのページを描き直す", () =>
  Effect.gen(function* republishesOnShellChange() {
    const id = yield* addVideo("メドレー");
    yield* withCatalog(publish);
    shells.push('<script type="speculationrules">{}</script>');
    yield* withCatalog(publish);
    shells.splice(ONE_SHELL);
    rendered.splice(NOTHING);
    yield* withCatalog(publish);

    expect(rendered).toContain(`/videos/${id.toString()}`);
  }),
);

const storedKeys = pages.bucket.pipe(
  Effect.flatMap((bucket) => Effect.promise(() => bucket.list({ prefix: "assets/" }))),
  Effect.map(({ objects }) =>
    pipe(
      objects,
      Arr.map((object) => object.key),
    ),
  ),
);

it.effect("トップが読む資産と CSS が読むフォントを R2 に写し、次のデプロイ後も残す", () =>
  Effect.gen(function* keepsAssets() {
    shells.push(STYLE);
    yield* withCatalog(publish);
    shells.splice(NOTHING, shells.length, '<script src="/assets/app-2.js"></script>', STYLE);
    yield* withCatalog(publish);
    const keys = yield* storedKeys;

    expect(new Set(keys)).toStrictEqual(
      new Set(["assets/app-1.js", "assets/app-2.js", "assets/font-1.woff2", "assets/index-1.css"]),
    );
  }),
);

it.effect("写した資産は次の回で取り直さない", () =>
  Effect.gen(function* copiesOnce() {
    shells.push(STYLE);
    yield* withCatalog(publish);
    rendered.splice(NOTHING);
    yield* withCatalog(publish);

    expect(rendered).toStrictEqual(["/"]);
  }),
);

const addSongPart = (videoId: number): Effect.Effect<number> =>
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
