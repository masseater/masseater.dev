import { Option, String as Str, pipe } from "effect";

/** @hime5 plover.sampling.trace-digits */
const TRACE_DIGITS = 8;

/** @hime5 plover.sampling.start */
const START = 0;

/** @hime5 plover.sampling.hex */
const HEX = 16;

/** @hime5 plover.sampling.range */
const RANGE = 4_294_967_296;

/**
 * A draw in [0, 1) that decides whether a trace or a log of this page is
 * kept: the first 8 hex digits of its trace id, so that every span and log
 * of one trace share it, or the draw of the page for a log without a trace.
 *
 * @internal
 */
export const drawOf = (traceId: string | undefined, page: number): number =>
  pipe(
    Option.fromNullishOr(traceId),
    Option.map((id) => Number.parseInt(Str.slice(START, TRACE_DIGITS)(id), HEX) / RANGE),
    Option.filter(Number.isFinite),
    Option.getOrElse(() => page),
  );
