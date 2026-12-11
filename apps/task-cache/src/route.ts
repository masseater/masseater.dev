import { Array as Arr, Effect, Option, String as Str, pipe } from "effect";

import type { Target } from "#/admit-caller/index.ts";
import { Limits } from "#/config/index.ts";
import type { BlobRef } from "#/entry/index.ts";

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

const namespaceOf = (raw: string | undefined): Option.Option<string> =>
  pipe(
    Option.fromUndefinedOr(raw),
    Option.filter((value) => NAMESPACE_PATTERN.test(value)),
  );

const plainRouteOf = (request: Request, url: URL): Option.Option<Routed> => {
  const [leading, projects, rawNamespace, rawPlain, ...extra] = Str.split(url.pathname, "/");
  if (leading !== "" || projects !== "projects" || !Arr.isReadonlyArrayEmpty(extra)) {
    return Option.none();
  }
  const namespace = namespaceOf(rawNamespace);
  const plain = pipe(
    Option.fromUndefinedOr(rawPlain),
    Option.filter((value) => PLAIN_ACTIONS.has(value)),
  );
  return pipe(
    Option.all({ namespace, plain }),
    Option.map((matched): Routed => ({
      namespace: matched.namespace,
      audience: `${url.origin}/projects/${matched.namespace}`,
      action: `${request.method} ${matched.plain}`,
      blob: Option.none(),
    })),
  );
};

const blobRouteOf = (request: Request, url: URL): Option.Option<Routed> => {
  const [leading, projects, rawNamespace, operation, rawBlobKey, ...extra] = Str.split(
    url.pathname,
    "/",
  );
  if (
    leading !== "" ||
    projects !== "projects" ||
    operation !== BLOB_OPERATION ||
    !Arr.isReadonlyArrayEmpty(extra)
  ) {
    return Option.none();
  }
  const namespace = namespaceOf(rawNamespace);
  const blob = pipe(Option.fromUndefinedOr(rawBlobKey), Option.flatMap(parseBlobRef));
  return pipe(
    Option.all({ namespace, blob }),
    Option.map((matched): Routed => ({
      namespace: matched.namespace,
      audience: `${url.origin}/projects/${matched.namespace}`,
      action: `${request.method} ${BLOB_OPERATION}`,
      blob: Option.some(matched.blob),
    })),
  );
};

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
