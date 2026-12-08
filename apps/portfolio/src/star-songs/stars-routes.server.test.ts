import { Array as Arr, Effect, String as Str, pipe } from "effect";
import { beforeEach, expect, test } from "vite-plus/test";

import {
  MISSING_ARTICLE,
  changeSalt,
  flood,
  forgetReturnedRows,
  fromIp,
  jsonOf,
  limitedKeys,
  resetSite,
  returnedRows,
  storedVisitors,
} from "./stars.test.support.ts";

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

/** @hime5 portfolio.stars-routes.server.test.not-found */
const NOT_FOUND = 404;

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
