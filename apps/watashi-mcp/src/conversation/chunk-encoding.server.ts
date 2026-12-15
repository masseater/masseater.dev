import { promisify } from "node:util";
import { zstdDecompress } from "node:zlib";

import { Effect, String as Str, pipe } from "effect";

/** @hime5 watashi-mcp.conversation.chunk-encoding.zstd-magic */
const ZSTD_MAGIC = 4_247_762_216;

/** @hime5 watashi-mcp.conversation.chunk-encoding.zstd-magic-bytes */
const ZSTD_MAGIC_BYTES = 4;

/** @hime5 watashi-mcp.conversation.chunk-encoding.start */
const START = 0;

/** @hime5 watashi-mcp.conversation.chunk-encoding.zstd-suffix */
export const ZSTD_SUFFIX = ".jsonl.zst";

/** @hime5 watashi-mcp.conversation.chunk-encoding.zstd-type */
export const ZSTD_TYPE = "application/zstd";

export const isZstd = (body: Uint8Array): boolean =>
  body.byteLength >= ZSTD_MAGIC_BYTES &&
  new DataView(body.buffer, body.byteOffset).getUint32(START, true) === ZSTD_MAGIC;

const unzstd = promisify(zstdDecompress);

const zstdText = <Failure>(
  body: ReadableStream<Uint8Array<ArrayBuffer>>,
  failed: (cause: unknown) => Failure,
): Effect.Effect<string, Failure> =>
  Effect.tryPromise({ try: () => new Response(body).arrayBuffer(), catch: failed }).pipe(
    Effect.flatMap((bytes) =>
      Effect.tryPromise({ try: () => unzstd(new Uint8Array(bytes)), catch: failed }),
    ),
    Effect.map((text) => new TextDecoder().decode(text)),
  );

const gzipText = <Failure>(
  body: ReadableStream<Uint8Array<ArrayBuffer>>,
  failed: (cause: unknown) => Failure,
): Effect.Effect<string, Failure> =>
  Effect.tryPromise({
    try: () => new Response(body.pipeThrough(new DecompressionStream("gzip"))).text(),
    catch: failed,
  });

export const decodedText = <Failure>(
  objectKey: string,
  body: ReadableStream<Uint8Array<ArrayBuffer>>,
  failed: (cause: unknown) => Failure,
): Effect.Effect<string, Failure> => {
  if (pipe(objectKey, Str.endsWith(ZSTD_SUFFIX))) {
    return zstdText(body, failed);
  }
  return gzipText(body, failed);
};
