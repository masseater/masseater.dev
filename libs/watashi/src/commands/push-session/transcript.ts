import { Array as Arr, Effect, FileSystem, Option, Path, String as Str, pipe } from "effect";
import type { PlatformError, Scope } from "effect";

/**
 * @hime5 watashi.transcript.chunk
 * @internal
 */
export type Chunk = Readonly<{ start: number; end: number; text: string }>;

/**
 * @hime5 watashi.transcript.transcript-file
 * @internal
 */
export type TranscriptFile = Readonly<{ file: string; path: string }>;

/**
 * @hime5 watashi.transcript.read
 * @internal
 */
export type Read = Readonly<{ path: string; start: number; maxBytes: number }>;

/** @hime5 watashi.transcript.reader */
type Reader = (
  position: number,
  size: number,
) => Effect.Effect<Uint8Array, PlatformError.PlatformError>;

/**
 * @hime5 watashi.transcript.max-chunk-bytes
 * @internal
 */
export const MAX_CHUNK_BYTES = 2_097_152;

/** @hime5 watashi.transcript.newline */
const NEWLINE = 10;

/** @hime5 watashi.transcript.not-found */
const NOT_FOUND = -1;

/** @hime5 watashi.transcript.newline-length */
const NEWLINE_LENGTH = 1;

/** @hime5 watashi.transcript.start */
const START = 0;

/** @hime5 watashi.transcript.subagent-suffix */
const SUBAGENT_SUFFIX = ".jsonl";

/** @hime5 watashi.transcript.decoder */
const decoder = new TextDecoder();

const readerOf = Effect.fn(function* readerOf(
  path: string,
): Effect.fn.Return<
  Readonly<{ size: number; read: Reader }>,
  PlatformError.PlatformError,
  FileSystem.FileSystem | Scope.Scope
> {
  const fs = yield* FileSystem.FileSystem;
  const file = yield* fs.open(path, { flag: "r" });
  const info = yield* file.stat;
  const read: Reader = (position, size) =>
    file
      .seek(BigInt(position), "start")
      .pipe(
        Effect.andThen(file.readAlloc(size)),
        Effect.map(Option.getOrElse(() => new Uint8Array())),
      );
  return { size: Number(info.size), read };
});

const concat = (parts: readonly Uint8Array[]): Uint8Array =>
  Uint8Array.from(
    pipe(
      parts,
      Arr.flatMap((part) => [...part]),
    ),
  );

/** @hime5 watashi.transcript.long-line */
type LongLine = Readonly<{
  read: Reader;
  start: number;
  size: number;
  parts: readonly Uint8Array[];
  position: number;
}>;

const longLine = (
  line: LongLine,
): Effect.Effect<Option.Option<Chunk>, PlatformError.PlatformError> => {
  const { read, start, size, parts, position } = line;
  if (position >= size) {
    return Effect.succeedNone;
  }
  return read(position, MAX_CHUNK_BYTES).pipe(
    Effect.flatMap((block) => {
      if (block.byteLength === START) {
        return Effect.succeedNone;
      }
      const newline = block.indexOf(NEWLINE);
      if (newline === NOT_FOUND) {
        return longLine({
          ...line,
          parts: [...parts, block],
          position: position + block.byteLength,
        });
      }
      const text = decoder.decode(
        concat([...parts, block.subarray(START, newline + NEWLINE_LENGTH)]),
      );
      return Effect.succeedSome({ start, end: position + newline + NEWLINE_LENGTH, text });
    }),
  );
};

const chunkOf = (view: Uint8Array, request: Read): Option.Option<Chunk> => {
  const lastNewline = view.lastIndexOf(NEWLINE);
  if (lastNewline === NOT_FOUND) {
    return Option.none();
  }
  return Option.some({
    start: request.start,
    end: request.start + lastNewline + NEWLINE_LENGTH,
    text: decoder.decode(view.subarray(START, lastNewline + NEWLINE_LENGTH)),
  });
};

/** @internal */
export const readChunk = Effect.fn(function* readChunk(request: Read) {
  const { size, read } = yield* readerOf(request.path);
  if (size <= request.start) {
    return Option.none();
  }
  const view = yield* read(request.start, Math.min(size - request.start, request.maxBytes));
  const found = chunkOf(view, request);
  if (Option.isSome(found) || view.byteLength < request.maxBytes) {
    return found;
  }
  return yield* longLine({
    read,
    start: request.start,
    size,
    parts: [],
    position: request.start,
  });
}, Effect.scoped);

const subagentFiles = Effect.fn(function* subagentFiles(
  directory: string,
): Effect.fn.Return<
  readonly TranscriptFile[],
  PlatformError.PlatformError,
  FileSystem.FileSystem | Path.Path
> {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const names = yield* fs.readDirectory(directory);
  return pipe(
    names,
    Arr.filter(Str.endsWith(SUBAGENT_SUFFIX)),
    Arr.sortBy(Str.Order),
    Arr.map((name) => ({
      file: `subagents/${Str.slice(START, -SUBAGENT_SUFFIX.length)(name)}`,
      path: path.join(directory, name),
    })),
  );
});

/** @internal */
export const transcriptFiles = Effect.fn(function* transcriptFiles(
  transcript: TranscriptFile,
): Effect.fn.Return<
  readonly TranscriptFile[],
  PlatformError.PlatformError,
  FileSystem.FileSystem | Path.Path
> {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const directory = path.join(path.dirname(transcript.path), transcript.file, "subagents");
  const exists = yield* fs.exists(directory);
  if (!exists) {
    return [transcript];
  }
  const subagents = yield* subagentFiles(directory);
  return [transcript, ...subagents];
});
