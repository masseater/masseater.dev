import { promisify } from "node:util";
import { zstdDecompress } from "node:zlib";

import { Effect, Option, String as Str, pipe } from "effect";

/** @hime5 watashi-mcp.conversation.chunk-encoding.chunk-encoding */
export type ChunkEncoding = "gzip" | "zstd";

/** @hime5 watashi-mcp.conversation.chunk-encoding.gzip-magic */
const GZIP_MAGIC = 0x8b_1f;

/** @hime5 watashi-mcp.conversation.chunk-encoding.zstd-magic */
const ZSTD_MAGIC = 0xfd_2f_b5_28;

/** @hime5 watashi-mcp.conversation.chunk-encoding.zstd-magic-bytes */
const ZSTD_MAGIC_BYTES = 4;

/** @hime5 watashi-mcp.conversation.chunk-encoding.gzip-magic-bytes */
const GZIP_MAGIC_BYTES = 2;

/** @hime5 watashi-mcp.conversation.chunk-encoding.start */
const START = 0;

/** @hime5 watashi-mcp.conversation.chunk-encoding.suffix */
const SUFFIX: Readonly<Record<ChunkEncoding, string>> = {
  gzip: ".jsonl.gz",
  zstd: ".jsonl.zst",
};

/** @hime5 watashi-mcp.conversation.chunk-encoding.content-type */
const CONTENT_TYPE: Readonly<Record<ChunkEncoding, string>> = {
  gzip: "application/gzip",
  zstd: "application/zstd",
};

const headerOf = (body: Uint8Array): DataView => new DataView(body.buffer, body.byteOffset);

const isZstd = (body: Uint8Array): boolean =>
  body.byteLength >= ZSTD_MAGIC_BYTES && headerOf(body).getUint32(START, true) === ZSTD_MAGIC;

const isGzip = (body: Uint8Array): boolean =>
  body.byteLength >= GZIP_MAGIC_BYTES && headerOf(body).getUint16(START, true) === GZIP_MAGIC;

export const encodingOf = (body: Uint8Array): Option.Option<ChunkEncoding> =>
  Option.firstSomeOf([
    Option.liftPredicate("zstd" as const, () => isZstd(body)),
    Option.liftPredicate("gzip" as const, () => isGzip(body)),
  ]);

export const suffixOf = (encoding: ChunkEncoding): string => SUFFIX[encoding];

export const contentTypeOf = (encoding: ChunkEncoding): string => CONTENT_TYPE[encoding];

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
  if (pipe(objectKey, Str.endsWith(SUFFIX.zstd))) {
    return zstdText(body, failed);
  }
  return gzipText(body, failed);
};
