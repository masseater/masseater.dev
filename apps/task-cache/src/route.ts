import { Effect, Option, String as Str, pipe } from "effect";

import type { Target } from "#/admit-caller/index.ts";
import { Limits } from "#/config/index.ts";
import type { BlobRef } from "#/entry/index.ts";

/** @hime5 task-cache.route.plain-pattern */
const PLAIN_PATTERN = new URLPattern({ pathname: "/projects/:namespace/:plain" });

/** @hime5 task-cache.route.blob-pattern */
const BLOB_PATTERN = new URLPattern({ pathname: "/projects/:namespace/blob/:blobKey" });

/** @hime5 task-cache.route.namespace-pattern */
const NAMESPACE_PATTERN = /^[a-z0-9][a-z0-9._-]{0,62}$/u;

/** @hime5 task-cache.route.blob-id-pattern */
const BLOB_ID_PATTERN = /^[0-9]{1,15}$/u;

/** @hime5 task-cache.route.key-hex-pattern */
const KEY_HEX_PATTERN = /^[0-9a-f]{64}$/u;

/** @hime5 task-cache.route.plain-actions */
const PLAIN_ACTIONS = new Set(["fetch", "store"]);

/** @hime5 task-cache.route.blob-separator */
const BLOB_SEPARATOR = "-";

/** @hime5 task-cache.route.blob-operation */
const BLOB_OPERATION = "blob";

/** @hime5 task-cache.route.start */
const START = 0;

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

const parseBlobRef = (blobKey: string): Option.Option<BlobRef> =>
  pipe(
    Str.indexOf(BLOB_SEPARATOR)(blobKey),
    Option.flatMap((separator) => {
      const idText = Str.slice(START, separator)(blobKey);
      const key = Str.slice(separator + BLOB_SEPARATOR.length)(blobKey);
      if (!BLOB_ID_PATTERN.test(idText) || !KEY_HEX_PATTERN.test(key)) {
        return Option.none();
      }
      return Option.some({ id: Number(idText), key });
    }),
  );

const plainRouteOf = (request: Request, url: URL): Option.Option<Routed> =>
  pipe(
    Option.fromNullishOr(PLAIN_PATTERN.exec({ pathname: url.pathname })),
    Option.flatMap(({ pathname: { groups } }) =>
      Option.all({
        namespace: pipe(
          Option.fromNullishOr(groups["namespace"]),
          Option.filter((value) => NAMESPACE_PATTERN.test(value)),
        ),
        plain: pipe(
          Option.fromNullishOr(groups["plain"]),
          Option.filter((value) => PLAIN_ACTIONS.has(value)),
        ),
      }),
    ),
    Option.map(({ namespace, plain }): Routed => ({
      namespace,
      audience: `${url.origin}/projects/${namespace}`,
      action: `${request.method} ${plain}`,
      blob: Option.none(),
    })),
  );

const blobRouteOf = (request: Request, url: URL): Option.Option<Routed> =>
  pipe(
    Option.fromNullishOr(BLOB_PATTERN.exec({ pathname: url.pathname })),
    Option.flatMap(({ pathname: { groups } }) =>
      Option.all({
        namespace: pipe(
          Option.fromNullishOr(groups["namespace"]),
          Option.filter((value) => NAMESPACE_PATTERN.test(value)),
        ),
        blob: pipe(Option.fromNullishOr(groups["blobKey"]), Option.flatMap(parseBlobRef)),
      }),
    ),
    Option.map(({ namespace, blob }): Routed => ({
      namespace,
      audience: `${url.origin}/projects/${namespace}`,
      action: `${request.method} ${BLOB_OPERATION}`,
      blob: Option.some(blob),
    })),
  );

/** @internal */
export const routeOf = (request: Request): Option.Option<Routed> => {
  const url = new URL(request.url);
  return Option.orElse(plainRouteOf(request, url), () => blobRouteOf(request, url));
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
