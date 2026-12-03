import { Array as Arr, Effect, Option, Record as Rec, String as Str, pipe } from "effect";
import { beforeEach } from "vite-plus/test";

import { resetSite, site } from "./site.test.support.ts";
import { serveSite } from "./site.ts";

beforeEach(() => Effect.runPromise(resetSite));

/** @internal */
export const ORIGIN = "https://masseater.dev";

/** @internal */
export const ARTICLE = "/api/stars/blogs/hello";

/** @internal */
export const IP = "192.0.2.1";

/** @internal */
export const OTHER_IP = "198.51.100.7";

/** @internal */
export const THIRD_IP = "203.0.113.9";

/** @internal */
export const IPV6 = "2001:db8:12:34::1";

/** @internal */
export const SAME_NETWORK_IPV6 = "2001:db8:12:34:aaaa:bbbb:cccc:dddd";

/** @internal */
export const OTHER_NETWORK_IPV6 = "2001:db8:12:35::1";

/** @internal */
export const IPV6_NETWORK = "2001:db8:12:34";

/** @internal */
export const NOT_FOUND = 404;

/** @internal */
export const TOO_MANY = 429;

/** @internal */
export const ONE_ROW = 1;

/** @internal */
export const SECURITY_TXT = "/.well-known/security.txt";

/** @internal */
export const VALIDITY = { minimum: 15_552_000_000, maximum: 31_536_000_000 };

/** @internal */
export const BOTH_SALTS = 2;

/** @internal */
export const ONE_NONCE = 1;

/** @internal */
export const NONCE_IN_POLICY = /'nonce-(?<nonce>[^']+)'/gu;

/** @internal */
export const NONCE_ON_TAG = /<(?:script|style)\b[^>]*\snonce="(?<nonce>[^"]+)"/gu;

/** @internal */
export const OPENING_TAGS = /<(?:script|style)\b/gu;

/** @internal */
export const SHA256_HEX = /^[0-9a-f]{64}$/u;

/** @internal */
export const fetchSite = (request: Request): Effect.Effect<Response> =>
  site.pipe(Effect.flatMap((found) => Effect.promise(() => serveSite(found)(request))));

/** @internal */
export const fromIp = (path: string, method: string, ip: string): Effect.Effect<Response> =>
  fetchSite(new Request(`${ORIGIN}${path}`, { method, headers: { "cf-connecting-ip": ip } }));

/** @internal */
export const jsonOf = (response: Response): Effect.Effect<unknown> =>
  Effect.promise(() => response.json());

/** @internal */
export const textOf = (response: Response): Effect.Effect<string> =>
  Effect.promise(() => response.text());

/** @internal */
export const page = fetchSite(
  new Request(`${ORIGIN}/`, { headers: { "Sec-Fetch-Dest": "document" } }),
);

/** @internal */
export const noncesIn = (text: string, pattern: RegExp): readonly string[] =>
  pipe(
    Arr.fromIterable(Str.matchAll(pattern)(text)),
    Arr.map(({ groups }) =>
      pipe(
        Option.fromNullishOr(groups),
        Option.flatMap((found) => Rec.get(found, "nonce")),
      ),
    ),
    Arr.getSomes,
  );

/** @internal */
export const policyOf = (response: Response): string =>
  response.headers.get("Content-Security-Policy") ?? "";

/** @internal */
export const firstNonce = (response: Response): Option.Option<string> =>
  Arr.head(noncesIn(policyOf(response), NONCE_IN_POLICY));
