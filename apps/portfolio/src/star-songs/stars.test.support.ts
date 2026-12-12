import type { D1Database } from "@cloudflare/workers-types";
import { makeD1 } from "@masseater.dev/d1-test";
import { Array as Arr, Effect, MutableRef, Option, Record as Rec, Schema } from "effect";
import { HttpRouter } from "effect/http";

import type { StarBindings } from "./star-site.server.ts";
import { starsContext, starsRoutes } from "./stars-routes.server.ts";

/** @hime5 portfolio.stars.test.support.first-salt */
const FIRST_SALT = "first-salt";

/** @hime5 portfolio.stars.test.support.missing-article */
export const MISSING_ARTICLE = "/blogs/missing";

/** @hime5 portfolio.stars.test.support.not-found */
const NOT_FOUND = 404;

/** @hime5 portfolio.stars.test.support.test-d1 */
const testD1 = makeD1({
  migrations: new URL("../../drizzle/", import.meta.url).href,
  tables: ["star"],
});

const { database, resetDatabase } = testD1;

/** @hime5 portfolio.stars.test.support.salt */
const salt = MutableRef.make(FIRST_SALT);

/** @hime5 portfolio.stars.test.support.flooded */
const flooded = MutableRef.make(false);

/** @hime5 portfolio.stars.test.support.limited */
const limited = MutableRef.make<readonly string[]>([]);

/** @hime5 portfolio.stars.test.support.returned */
const returned = MutableRef.make<readonly number[]>([]);

const tallied = (length: number): void => {
  MutableRef.update(returned, Arr.append(length));
};

const memberOf = (members: Readonly<Record<string, unknown>>, key: string | symbol): unknown =>
  Option.getOrUndefined(Rec.get(members, String(key)));

const counting = (statement: Readonly<D1PreparedStatement>): D1PreparedStatement =>
  new Proxy(statement, {
    get: (target, key) =>
      memberOf(
        {
          bind: (...values: readonly unknown[]) => counting(target.bind(...values)),
          all: () =>
            Effect.runPromise(
              Effect.promise(() => target.all()).pipe(
                Effect.tap(({ results }) =>
                  Effect.sync(() => {
                    tallied(results.length);
                  }),
                ),
              ),
            ),
          raw: () =>
            Effect.runPromise(
              Effect.promise(() => target.raw()).pipe(
                Effect.tap((rows) =>
                  Effect.sync(() => {
                    tallied(rows.length);
                  }),
                ),
              ),
            ),
          first: () => target.first(),
          run: () => target.run(),
        },
        key,
      ),
  });

const countingRows = (binding: Readonly<D1Database>): D1Database =>
  new Proxy(binding, {
    get: (target, key) =>
      memberOf(
        {
          prepare: (sql: string) => counting(target.prepare(sql)),
          exec: (sql: string) => target.exec(sql),
        },
        key,
      ),
  });

/** @hime5 portfolio.stars.test.support.limiter */
const limiter = {
  limit: ({ key }: Readonly<{ key: string }>): Promise<{ success: boolean }> => {
    MutableRef.update(limited, Arr.append(key));
    return Promise.resolve({ success: !MutableRef.get(flooded) });
  },
};

const missing = (): Response => new Response("", { status: NOT_FOUND });

const page = (): Response => new Response("", { headers: { "Content-Type": "text/html" } });

const assetFor = (request: Request): Response => {
  const { pathname } = new URL(request.url);
  if (pathname === MISSING_ARTICLE) {
    return missing();
  }
  return page();
};

/** @hime5 portfolio.stars.test.support.assets */
const assets = {
  fetch: (input: Request | string, init?: Readonly<{ method: string }>): Promise<Response> => {
    const request = new Request(input, init);
    return Promise.resolve(assetFor(request));
  },
};

export const changeSalt = (next: string): Effect.Effect<void> =>
  Effect.sync(() => {
    MutableRef.set(salt, next);
  });

/** @hime5 portfolio.stars.test.support.reset-site */
export const resetSite = Effect.sync(() => {
  MutableRef.set(salt, FIRST_SALT);
  MutableRef.set(flooded, false);
  MutableRef.set(limited, []);
  MutableRef.set(returned, []);
}).pipe(Effect.andThen(resetDatabase));

/** @hime5 portfolio.stars.test.support.flood */
export const flood = Effect.sync(() => {
  MutableRef.set(flooded, true);
});

/** @hime5 portfolio.stars.test.support.limited-keys */
export const limitedKeys = Effect.sync(() => MutableRef.get(limited));

/** @hime5 portfolio.stars.test.support.forget-returned-rows */
export const forgetReturnedRows = Effect.sync(() => {
  MutableRef.set(returned, []);
});

/** @hime5 portfolio.stars.test.support.returned-rows */
export const returnedRows = Effect.sync(() => MutableRef.get(returned));

/** @hime5 portfolio.star-songs.stars.test.support.stored-stars */
const StoredStars = Schema.Array(Schema.Struct({ visitor: Schema.String }));

const decodeStoredStars = Schema.decodeUnknownEffect(StoredStars);

/** @hime5 portfolio.stars.test.support.stored-visitors */
export const storedVisitors = database.pipe(
  Effect.flatMap((stars) => Effect.promise(() => stars.prepare("SELECT visitor FROM star").all())),
  Effect.flatMap(({ results }) => decodeStoredStars(results)),
  Effect.map(Arr.map(({ visitor }) => visitor)),
  Effect.orDie,
);

const { handler } = HttpRouter.toWebHandler(starsRoutes, { disableLogger: true });

/** @hime5 portfolio.stars.test.support.bindings */
const bindings: Effect.Effect<StarBindings> = database.pipe(
  Effect.map((stars) => ({
    STARS: countingRows(stars),
    STARS_LIMITER: limiter,
    ASSETS: assets,
    VISITOR_SALT: MutableRef.get(salt),
  })),
);

/** @hime5 portfolio.stars.test.support.origin */
export const ORIGIN = "https://masseater.dev";

export const fromIp = (path: string, method: string, ip: string): Effect.Effect<Response> =>
  bindings.pipe(
    Effect.flatMap(starsContext),
    Effect.flatMap((context) =>
      Effect.promise(() =>
        handler(
          new Request(`${ORIGIN}${path}`, { method, headers: { "cf-connecting-ip": ip } }),
          context,
        ),
      ),
    ),
    Effect.scoped,
  );

export const jsonOf = (response: Response): Effect.Effect<unknown> =>
  Effect.promise(() => response.json());
