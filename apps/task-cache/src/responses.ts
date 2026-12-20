/** @hime5 task-cache.responses.cbor */
const CBOR = "application/cbor";

/** @hime5 task-cache.responses.octet-stream */
const OCTET_STREAM = "application/octet-stream";

/** @hime5 task-cache.responses.no-store */
const NO_STORE = "no-store";

/** @hime5 task-cache.responses.source-header */
export const SOURCE_HEADER = "x-task-cache-source";

/** @hime5 task-cache.responses.cached-source */
export const CACHED_SOURCE = "cached";

/** @hime5 task-cache.responses.status */
export const STATUS = {
  ok: 200,
  badRequest: 400,
  unauthorized: 401,
  notFound: 404,
  tooLarge: 413,
  tooMany: 429,
  serverError: 500,
} as const;

export const status = (code: number): Response => new Response("", { status: code });

export const cbor = (body: Uint8Array<ArrayBuffer>): Response =>
  new Response(body, {
    headers: { "content-type": CBOR, "cache-control": NO_STORE },
  });

export const stream =
  (length: number) =>
  (body: ReadableStream): Response =>
    new Response(body, {
      headers: {
        "content-type": OCTET_STREAM,
        "content-length": String(length),
        "cache-control": NO_STORE,
      },
    });

export const answered = (body: Uint8Array<ArrayBuffer>, source: string): Response =>
  new Response(body, {
    headers: { "content-type": CBOR, "cache-control": NO_STORE, [SOURCE_HEADER]: source },
  });
