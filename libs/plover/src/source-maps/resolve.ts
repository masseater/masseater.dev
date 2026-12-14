import { TraceMap, originalPositionFor, sourceContentFor } from "@jridgewell/trace-mapping";
import type { SourceMapInput } from "@jridgewell/trace-mapping";
import { Array as Arr, Option, String as Str, pipe } from "effect";

import type { Frame } from "./frames.ts";

/** @hime5 plover.source-maps.context-radius */
const CONTEXT_RADIUS = 3;

/** @hime5 plover.source-maps.first-line */
const FIRST_LINE = 1;

/** @hime5 plover.source-maps.column-base */
const COLUMN_BASE = 1;

/**
 * Why a frame could not be traced back to its source: no map for its file,
 * the version that served it has expired, the map has no position for it,
 * or the token may not read the map.
 *
 * @hime5 plover.source-maps.unresolved
 * @internal
 */
export type Unresolved = "no-map" | "expired" | "no-position" | "forbidden";

/**
 * @hime5 plover.source-maps.context
 * @internal
 */
export interface Context {
  readonly from: number;
  readonly lines: readonly string[];
}

/**
 * A map that frames are traced through, read once per file.
 *
 * @internal
 */
export const traceMapOf = (map: SourceMapInput): TraceMap => new TraceMap(map);

/**
 * The place in the source of a frame of the generated code. The source is
 * the path the build wrote, from the repository root for the files of the
 * repository.
 *
 * @internal
 */
export const originalFrame = (map: TraceMap, frame: Frame): Option.Option<Frame> => {
  const found = originalPositionFor(map, {
    line: frame.line,
    column: frame.column - COLUMN_BASE,
  });
  return Option.all({
    file: Option.fromNullishOr(found.source),
    line: Option.fromNullishOr(found.line),
    column: pipe(
      Option.fromNullishOr(found.column),
      Option.map((column) => column + COLUMN_BASE),
    ),
    name: Option.fromNullishOr(found.name).pipe(Option.orElseSome(() => frame.name)),
  });
};

/**
 * The lines around a traced frame, from the sources the map carries.
 *
 * @internal
 */
export const contextOf = (map: TraceMap, frame: Frame): Option.Option<Context> =>
  pipe(
    Option.fromNullishOr(sourceContentFor(map, frame.file)),
    Option.map((content) => {
      const from = Math.max(FIRST_LINE, frame.line - CONTEXT_RADIUS);
      const all = Str.split("\n")(content);
      const lines = pipe(
        all,
        Arr.drop(from - FIRST_LINE),
        Arr.take(frame.line + CONTEXT_RADIUS - from + FIRST_LINE),
      );
      return { from, lines };
    }),
  );
