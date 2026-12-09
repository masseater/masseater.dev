import {
  Array as Arr,
  Boolean,
  HashSet,
  Option,
  Order,
  Record as Rec,
  String as Str,
  pipe,
} from "effect";

/** @hime5 med-db.neighbors.neighbor */
export type Neighbor = Readonly<{ id: number; title: string; count: number }>;

/** @hime5 med-db.neighbors.neighbors */
export type Neighbors = Readonly<{
  orderedVideos: number;
  before: readonly Neighbor[];
  after: readonly Neighbor[];
  layered: readonly Neighbor[];
}>;

/** @hime5 med-db.neighbors.sibling-part */
export type SiblingPart = Readonly<{
  videoId: number;
  position: number;
  songId: number;
  title: string;
  startSec: Option.Option<number>;
  endSec: Option.Option<number>;
}>;

/** @hime5 med-db.neighbors.neighbor-limit */
export const NEIGHBOR_LIMIT = 12;

/** @hime5 med-db.neighbors.step */
const STEP = 1;

const byPosition = Order.mapInput(Order.Number, ({ position }: SiblingPart) => position);

const byCountThenTitle = Order.combine(
  Order.flip(Order.mapInput(Order.Number, ({ count }: Neighbor) => count)),
  Order.mapInput(Str.Order, ({ title }: Neighbor) => title),
);

const overlaps = (left: SiblingPart, right: SiblingPart): boolean =>
  pipe(
    Option.all([left.startSec, left.endSec, right.startSec, right.endSec]),
    Option.exists(
      ([leftStart, leftEnd, rightStart, rightEnd]) => rightStart < leftEnd && rightEnd > leftStart,
    ),
  );

const counted = (neighbors: readonly SiblingPart[]): readonly Neighbor[] =>
  pipe(
    Arr.groupBy(neighbors, ({ songId }) => songId.toString()),
    Rec.values,
    Arr.map((group): Neighbor => {
      const { songId, title } = Arr.headNonEmpty(group);
      return { id: songId, title, count: group.length };
    }),
    (found) => Arr.sort(found, byCountThenTitle),
    Arr.take(NEIGHBOR_LIMIT),
  );

/** @hime5 med-db.neighbors.around */
type Around = Readonly<{
  before: readonly SiblingPart[];
  after: readonly SiblingPart[];
  layered: readonly SiblingPart[];
}>;

const aroundIn = (songId: number, parts: readonly SiblingPart[], ordered: boolean): Around => {
  const sorted = Arr.sort(parts, byPosition);
  const own = pipe(
    sorted,
    Arr.filter((part) => part.songId === songId),
  );
  const adjacent = (offset: number): readonly SiblingPart[] =>
    Boolean.match(ordered, {
      onFalse: () => [],
      onTrue: () =>
        pipe(
          own,
          Arr.flatMap((part) =>
            pipe(
              sorted,
              Arr.findFirstIndex((other) => other === part),
              Option.flatMap((index) => Arr.get(sorted, index + offset)),
              Option.filter((other) => other.songId !== songId),
              Option.toArray,
            ),
          ),
        ),
    });
  return {
    before: adjacent(-STEP),
    after: adjacent(STEP),
    layered: pipe(
      own,
      Arr.flatMap((part) =>
        pipe(
          sorted,
          Arr.filter((other) => other !== part && other.songId !== songId && overlaps(part, other)),
        ),
      ),
    ),
  };
};

export const neighborsOf = (
  songId: number,
  orderedVideoIds: HashSet.HashSet<number>,
  siblings: readonly SiblingPart[],
): Neighbors => {
  const around = pipe(
    Arr.groupBy(siblings, ({ videoId }) => videoId.toString()),
    Rec.values,
    Arr.map((parts) =>
      aroundIn(songId, parts, HashSet.has(orderedVideoIds, Arr.headNonEmpty(parts).videoId)),
    ),
  );
  const gather = (pick: (found: Around) => readonly SiblingPart[]): readonly Neighbor[] =>
    pipe(around, Arr.flatMap(pick), counted);
  return {
    orderedVideos: HashSet.size(orderedVideoIds),
    before: gather(({ before }) => before),
    after: gather(({ after }) => after),
    layered: gather(({ layered }) => layered),
  };
};
