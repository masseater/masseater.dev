import type { D1Database } from "@cloudflare/workers-types";
import { makeD1 } from "@masseater.dev/d1-test";
import {
  Array as Arr,
  Effect,
  String as Str,
  pipe,
  MutableRef,
  Option,
  Record as Rec,
  Schema,
} from "effect";
import { HttpRouter } from "effect/http";
import { beforeEach, expect, test } from "vite-plus/test";

import type { StarBindings } from "./star-site.server.ts";
import { starsContext, starsRoutes } from "./stars-routes.server.ts";

/** @hime5 portfolio.stars-routes.server.test.missing-article */
const MISSING_ARTICLE = "/blogs/missing";

/** @hime5 portfolio.stars-routes.server.test.first-salt */
const FIRST_SALT = "first-salt";

/** @hime5 portfolio.stars-routes.server.test.salt */
const salt = MutableRef.make(FIRST_SALT);

const changeSalt = (next: string): Effect.Effect<void> =>
  Effect.sync(() => {
    MutableRef.set(salt, next);
  });

/** @hime5 portfolio.stars-routes.server.test.flooded */
const flooded = MutableRef.make(false);

/** @hime5 portfolio.stars-routes.server.test.flood */
const flood = Effect.sync(() => {
  MutableRef.set(flooded, true);
});

/** @hime5 portfolio.stars-routes.server.test.returned */
const returned = MutableRef.make<readonly number[]>([]);

/** @hime5 portfolio.stars-routes.server.test.forget-returned-rows */
const forgetReturnedRows = Effect.sync(() => {
  MutableRef.set(returned, []);
});

/** @hime5 portfolio.stars-routes.server.test.test-d1 */
const testD1 = makeD1({
  migrations: new URL("../../drizzle/", import.meta.url).href,
  tables: ["star"],
});

const { database, resetDatabase } = testD1;

const memberOf = (members: Readonly<Record<string, unknown>>, key: string | symbol): unknown =>
  Option.getOrUndefined(Rec.get(members, String(key)));

const tallied = (length: number): void => {
  MutableRef.update(returned, Arr.append(length));
};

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

/** @hime5 portfolio.stars-routes.server.test.limited */
const limited = MutableRef.make<readonly string[]>([]);

/** @hime5 portfolio.stars-routes.server.test.limiter */
const limiter = {
  limit: ({ key }: Readonly<{ key: string }>): Promise<{ success: boolean }> => {
    MutableRef.update(limited, Arr.append(key));
    return Promise.resolve({ success: !MutableRef.get(flooded) });
  },
};

/** @hime5 portfolio.stars-routes.server.test.not-found */
const NOT_FOUND = 404;

const missing = (): Response => new Response("", { status: NOT_FOUND });

const page = (): Response => new Response("", { headers: { "Content-Type": "text/html" } });

const assetFor = (request: Request): Response => {
  const { pathname } = new URL(request.url);
  if (pathname === MISSING_ARTICLE) {
    return missing();
  }
  return page();
};

/** @hime5 portfolio.stars-routes.server.test.assets */
const assets = {
  fetch: (input: Request | string, init?: Readonly<{ method: string }>): Promise<Response> => {
    const request = new Request(input, init);
    return Promise.resolve(assetFor(request));
  },
};

/** @hime5 portfolio.stars-routes.server.test.bindings */
const bindings: Effect.Effect<StarBindings> = database.pipe(
  Effect.map((stars) => ({
    STARS: countingRows(stars),
    STARS_LIMITER: limiter,
    ASSETS: assets,
    VISITOR_SALT: MutableRef.get(salt),
  })),
);

const { handler } = HttpRouter.toWebHandler(starsRoutes, { disableLogger: true });

/** @hime5 portfolio.stars-routes.server.test.origin */
const ORIGIN = "https://masseater.dev";

const fromIp = (path: string, method: string, ip: string): Effect.Effect<Response> =>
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

const jsonOf = (response: Response): Effect.Effect<unknown> =>
  Effect.promise(() => response.json());

/** @hime5 portfolio.stars-routes.server.test.limited-keys */
const limitedKeys = Effect.sync(() => MutableRef.get(limited));

/** @hime5 portfolio.stars-routes.server.test.reset-site */
const resetSite = Effect.sync(() => {
  MutableRef.set(salt, FIRST_SALT);
  MutableRef.set(flooded, false);
  MutableRef.set(limited, []);
  MutableRef.set(returned, []);
}).pipe(Effect.andThen(resetDatabase));

/** @hime5 portfolio.stars-routes.server.test.returned-rows */
const returnedRows = Effect.sync(() => MutableRef.get(returned));

/** @hime5 portfolio.stars-routes.server.test.stored-stars */
const StoredStars = Schema.Array(Schema.Struct({ visitor: Schema.String }));

const decodeStoredStars = Schema.decodeUnknownEffect(StoredStars);

/** @hime5 portfolio.stars-routes.server.test.stored-visitors */
const storedVisitors = database.pipe(
  Effect.flatMap((stars) => Effect.promise(() => stars.prepare("SELECT visitor FROM star").all())),
  Effect.flatMap(({ results }) => decodeStoredStars(results)),
  Effect.map(Arr.map(({ visitor }) => visitor)),
  Effect.orDie,
);

/** @hime5 portfolio.stars-routes.server.test.article */
const ARTICLE = "/api/stars/blogs/hello";

/** @hime5 portfolio.stars-routes.server.test.ip */
const IP = "192.0.2.1";

/** @hime5 portfolio.stars-routes.server.test.other-ip */
const OTHER_IP = "198.51.100.7";

/** @hime5 portfolio.stars-routes.server.test.third-ip */
const THIRD_IP = "203.0.113.9";

/** @hime5 portfolio.stars-routes.server.test.ipv6 */
const IPV6 = "2001:db8:12:34::1";

/** @hime5 portfolio.stars-routes.server.test.same-network-ipv6 */
const SAME_NETWORK_IPV6 = "2001:db8:12:34:aaaa:bbbb:cccc:dddd";

/** @hime5 portfolio.stars-routes.server.test.other-network-ipv6 */
const OTHER_NETWORK_IPV6 = "2001:db8:12:35::1";

/** @hime5 portfolio.stars-routes.server.test.ipv6-network */
const IPV6_NETWORK = "2001:db8:12:34";

/** @hime5 portfolio.stars-routes.server.test.too-many */
const TOO_MANY = 429;

/** @hime5 portfolio.stars-routes.server.test.one-row */
const ONE_ROW = 1;

/** @hime5 portfolio.stars-routes.server.test.both-salts */
const BOTH_SALTS = 2;

/** @hime5 portfolio.stars-routes.server.test.sha256-hex */
const SHA256_HEX = /^[0-9a-f]{64}$/u;

beforeEach(() => Effect.runPromise(resetSite));

test("同じ IP から 2 回付けた star は 1 つと数える", () =>
  Effect.runPromise(
    Effect.gen(function* starTwice() {
      yield* fromIp(ARTICLE, "PUT", IP);
      const second = yield* fromIp(ARTICLE, "PUT", IP).pipe(Effect.flatMap(jsonOf));
      const seen = yield* fromIp(ARTICLE, "GET", OTHER_IP).pipe(Effect.flatMap(jsonOf));

      expect(second).toStrictEqual({ status: "found", count: 1, starred: true });
      expect(seen).toStrictEqual({ status: "found", count: 1, starred: false });
    }),
  ));

test("同じ /64 の IPv6 から付けた star は 1 つと数える", () =>
  Effect.runPromise(
    Effect.gen(function* starFromOneNetwork() {
      yield* fromIp(ARTICLE, "PUT", IPV6);
      const neighbour = yield* fromIp(ARTICLE, "PUT", SAME_NETWORK_IPV6).pipe(
        Effect.flatMap(jsonOf),
      );
      const other = yield* fromIp(ARTICLE, "PUT", OTHER_NETWORK_IPV6).pipe(Effect.flatMap(jsonOf));

      expect(neighbour).toStrictEqual({ status: "found", count: 1, starred: true });
      expect(other).toStrictEqual({ status: "found", count: 2, starred: true });
    }),
  ));

test("star の書き込みが上限を超えたら 429 で断り、何も書かない", () =>
  Effect.runPromise(
    Effect.gen(function* starWhileFlooded() {
      yield* flood;
      const added = yield* fromIp(ARTICLE, "PUT", IP);
      const removed = yield* fromIp(ARTICLE, "DELETE", IP);
      const visitors = yield* storedVisitors;

      expect(added.status).toBe(TOO_MANY);
      expect(removed.status).toBe(TOO_MANY);
      expect(visitors).toStrictEqual([]);
    }),
  ));

test("書き込みの上限は IPv6 を /64 にまとめて数え、読み取りは数えない", () =>
  Effect.runPromise(
    Effect.gen(function* countWrites() {
      yield* fromIp(ARTICLE, "PUT", IPV6);
      yield* fromIp(ARTICLE, "DELETE", SAME_NETWORK_IPV6);
      yield* fromIp(ARTICLE, "PUT", IP);
      yield* fromIp(ARTICLE, "GET", IP);
      const keys = yield* limitedKeys;

      expect(keys).toStrictEqual([IPV6_NETWORK, IPV6_NETWORK, IP]);
    }),
  ));

test("star を数える問い合わせは star の数だけの行を返さない", () =>
  Effect.runPromise(
    Effect.gen(function* countInSql() {
      yield* Effect.forEach([IP, OTHER_IP, THIRD_IP], (ip) => fromIp(ARTICLE, "PUT", ip), {
        concurrency: 1,
      });
      yield* forgetReturnedRows;
      const seen = yield* fromIp(ARTICLE, "GET", IP).pipe(Effect.flatMap(jsonOf));
      const rows = yield* returnedRows;

      expect(seen).toStrictEqual({ status: "found", count: 3, starred: true });
      expect(rows).toStrictEqual([ONE_ROW]);
    }),
  ));

test("IP はそのまま置かず、ソルトを混ぜたハッシュで置く", () =>
  Effect.runPromise(
    Effect.gen(function* starWithTwoSalts() {
      yield* fromIp(ARTICLE, "PUT", IP);
      yield* changeSalt("second-salt");
      yield* fromIp(ARTICLE, "PUT", IP);
      const visitors = yield* storedVisitors;
      const hashed = pipe(
        visitors,
        Arr.every((visitor) => SHA256_HEX.test(visitor)),
      );
      const leaked = pipe(visitors, Arr.some(Str.includes(IP)));

      expect(Arr.dedupe(visitors)).toHaveLength(BOTH_SALTS);
      expect(hashed).toBe(true);
      expect(leaked).toBe(false);
    }),
  ));

test("無い記事には star を付けない", () =>
  Effect.runPromise(
    Effect.gen(function* starMissing() {
      const answer = yield* fromIp(`/api/stars${MISSING_ARTICLE}`, "PUT", IP).pipe(
        Effect.flatMap(jsonOf),
      );
      const visitors = yield* storedVisitors;

      expect(answer).toStrictEqual({ status: "missing" });
      expect(visitors).toStrictEqual([]);
    }),
  ));

test("star の API が持たないメソッドは断り、何も書かない", () =>
  Effect.runPromise(
    Effect.gen(function* postStar() {
      const response = yield* fromIp(ARTICLE, "POST", IP);
      const visitors = yield* storedVisitors;

      expect(response.status).toBe(NOT_FOUND);
      expect(visitors).toStrictEqual([]);
    }),
  ));
