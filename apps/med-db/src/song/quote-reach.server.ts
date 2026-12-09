import { Array as Arr, Option, pipe } from "effect";

import { listedIn, lookup } from "#/catalog/index.ts";
import type { Catalog, PartRow, VideoRow } from "#/catalog/index.ts";

/** @hime5 med-db.quote-reach.server.quote-pair */
export type QuotePair = readonly [videoId: number, source: number];

/** @hime5 med-db.quote-reach.server.expansion */
type Expansion = Readonly<{
  sources: readonly number[];
  frontier: readonly QuotePair[];
  reached: readonly QuotePair[];
  depth: number;
}>;

export type VideoSummary = Pick<VideoRow, "id" | "title" | "kind" | "thumbnailUrl">;

/** @hime5 med-db.quote-reach.server.max-quote-depth */
const MAX_QUOTE_DEPTH = 10;

/** @hime5 med-db.quote-reach.server.first-depth */
const FIRST_DEPTH = 1;

/** @hime5 med-db.quote-reach.server.no-sources */
const NO_SOURCES: readonly number[] = [];

const pairKey = ([videoId, source]: QuotePair): string =>
  `${videoId.toString()}:${source.toString()}`;

export const sourcesByVideo = (
  pairs: readonly QuotePair[],
): ReadonlyMap<number, readonly number[]> => {
  const grouped = new Map<number, number[]>();
  for (const [videoId, source] of pairs) {
    grouped.set(videoId, [...(grouped.get(videoId) ?? NO_SOURCES), source]);
  }
  return grouped;
};

const quotingParts = (catalog: Catalog, videoIds: readonly number[]): readonly PartRow[] =>
  pipe(Arr.dedupe(videoIds), Arr.flatMap(listedIn(catalog.partsQuoting)));

const nextFrontier = (state: Expansion, parts: readonly PartRow[]): readonly QuotePair[] => {
  const frontier = sourcesByVideo(state.frontier);
  const known = new Set(pipe(state.reached, Arr.map(pairKey)));
  const sources = new Set(state.sources);
  const candidates = pipe(
    parts,
    Arr.filter((part) => !sources.has(part.videoId)),
    Arr.flatMap((part) =>
      pipe(
        Option.fromNullOr(part.refVideoId),
        Option.flatMap((ref) => Option.fromUndefinedOr(frontier.get(ref))),
        Option.getOrElse(() => NO_SOURCES),
        Arr.map((source): QuotePair => [part.videoId, source]),
      ),
    ),
  );
  return Arr.dedupeWith(
    pipe(
      candidates,
      Arr.filter((pair) => !known.has(pairKey(pair))),
    ),
    (left, right) => pairKey(left) === pairKey(right),
  );
};

const expand = (catalog: Catalog, state: Expansion): readonly QuotePair[] => {
  if (Arr.isReadonlyArrayEmpty(state.frontier) || state.depth > MAX_QUOTE_DEPTH) {
    return state.reached;
  }
  const quoted = pipe(
    state.frontier,
    Arr.map(([videoId]) => videoId),
  );
  const frontier = nextFrontier(state, quotingParts(catalog, quoted));
  return expand(catalog, {
    sources: state.sources,
    frontier,
    reached: [...state.reached, ...frontier],
    depth: state.depth + FIRST_DEPTH,
  });
};

export const quoteReach = (catalog: Catalog, sources: readonly number[]): readonly QuotePair[] =>
  expand(catalog, {
    sources,
    frontier: pipe(
      sources,
      Arr.map((id): QuotePair => [id, id]),
    ),
    reached: [],
    depth: FIRST_DEPTH,
  });

export const videoSummaries = (
  catalog: Catalog,
  videoIds: readonly number[],
): ReadonlyMap<number, VideoSummary> =>
  new Map(
    pipe(
      Arr.dedupe(videoIds),
      Arr.flatMap((id) => Option.toArray(lookup(catalog.video)(id))),
      Arr.map(({ id, title, kind, thumbnailUrl }): readonly [number, VideoSummary] => [
        id,
        { id, title, kind, thumbnailUrl },
      ]),
    ),
  );
