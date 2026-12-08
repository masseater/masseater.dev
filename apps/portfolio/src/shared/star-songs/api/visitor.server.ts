import { Effect } from "effect";
import { Hex } from "effect/encoding";
import { HttpServerRequest } from "effect/http";

import { clientNetwork } from "#/shared/star-songs/model/client-network.ts";

import { StarSite } from "./star-site.server.ts";

/** @hime5 portfolio.visitor.server.client-ip */
const CLIENT_IP = "cf-connecting-ip";

/** @hime5 portfolio.visitor.server.network */
const network = HttpServerRequest.HttpServerRequest.pipe(
  Effect.map(({ headers }) => clientNetwork(headers[CLIENT_IP] ?? "")),
);

/** @internal */
export const flooded = Effect.fn("stars.flooded")(function* flooded() {
  const { STARS_LIMITER } = yield* StarSite;
  const key = yield* network;
  const outcome = yield* Effect.promise(() => STARS_LIMITER.limit({ key }));
  return !outcome.success;
});

/** @internal */
export const visitorOf = Effect.fn("stars.visitor")(function* visitorOf() {
  const { VISITOR_SALT } = yield* StarSite;
  const salted = new TextEncoder().encode(`${VISITOR_SALT}:${yield* network}`);
  const digest = yield* Effect.promise(() => crypto.subtle.digest("SHA-256", salted));
  return Hex.encode(new Uint8Array(digest));
});
