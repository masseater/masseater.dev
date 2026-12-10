import { groupsOf } from "@r_masseater/node-repo/text";
import { Effect, Option, pipe } from "effect";

import type { Target } from "#/admit-caller/index.ts";
import { Limits } from "#/config/index.ts";
import type { BlobRef } from "#/entry/index.ts";

/** @hime5 task-cache.route.route */
const ROUTE =
  /^\/projects\/(?<namespace>[a-z0-9][a-z0-9._-]{0,62})\/(?:(?<plain>fetch|store)|blob\/(?<blob>[0-9]{1,15})-(?<key>[0-9a-f]{64}))$/u;

/** @hime5 task-cache.route.blob-operation */
const BLOB_OPERATION = "blob";

/** @hime5 task-cache.route.no-length */
const NO_LENGTH = "0";

/**
 * @hime5 task-cache.route.routed
 * @internal
 */
export interface Routed extends Target {
  readonly action: string;
  readonly blob: Option.Option<BlobRef>;
}

/** @internal */
export const routeOf = (request: Request): Option.Option<Routed> => {
  const url = new URL(request.url);
  const groups = groupsOf(ROUTE)(url.pathname);
  return pipe(
    groups,
    Option.bindTo("found"),
    Option.bind("namespace", ({ found }) => Option.fromNullishOr(found["namespace"])),
    Option.map(({ found, namespace }): Routed => ({
      namespace,
      audience: `${url.origin}/projects/${namespace}`,
      action: `${request.method} ${found["plain"] ?? BLOB_OPERATION}`,
      blob: Option.all({
        id: pipe(Option.fromNullishOr(found["blob"]), Option.map(Number)),
        key: Option.fromNullishOr(found["key"]),
      }),
    })),
  );
};

/** @internal */
export const bodyOf = Effect.fn("routes.bodyOf")(function* bodyOf(request: Request) {
  const limits = yield* Limits;
  const declared = Number(request.headers.get("content-length") ?? NO_LENGTH);
  if (declared > limits.requestBytes) {
    return Option.none<Uint8Array>();
  }
  const buffer = yield* Effect.promise(() => request.arrayBuffer());
  return Option.liftPredicate(
    new Uint8Array(buffer),
    (bytes) => bytes.length <= limits.requestBytes,
  );
});
