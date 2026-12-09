import { Array as Arr, Duration, Effect, Option, Order, Ref, Stream, pipe } from "effect";
import type { Note } from "rpp-kit";

import { song } from "#/song/index.ts";

import { createEngine, play } from "./engine.ts";
import type { Engine } from "./engine.ts";

/** @hime5 rpp-kit-demo.player.scheduled-note */
type Scheduled = Readonly<{ track: string; note: Note }>;

/** @hime5 rpp-kit-demo.player.lead-in */
const LEAD_IN = 0.05;

/** @hime5 rpp-kit-demo.player.lookahead */
const LOOKAHEAD = 0.25;

/** @hime5 rpp-kit-demo.player.tick-millis */
const TICK_MILLIS = 40;

/** @hime5 rpp-kit-demo.player.tick */
const TICK = Duration.millis(TICK_MILLIS);

const byStart = Order.mapInput(Order.Number, ({ note }: Scheduled) => note.start);

/** @hime5 rpp-kit-demo.player.unsorted */
const unsorted: readonly Scheduled[] = pipe(
  song.tracks,
  Arr.flatMap(({ name: track, items }) =>
    pipe(
      items,
      Arr.flatMap((item) => {
        if (item.source.kind === "midi") {
          return item.source.notes;
        }
        return [];
      }),
      Arr.map((note) => ({ track, note })),
    ),
  ),
);

/** @hime5 rpp-kit-demo.player.scheduled */
const scheduled = Arr.sortWith(unsorted, (entry) => entry, byStart);

const firstFrom = (from: number): number =>
  Option.getOrElse(
    Arr.findFirstIndex(scheduled, ({ note }) => note.start >= from),
    () => scheduled.length,
  );

/** @hime5 rpp-kit-demo.player.scoped-engine */
const scopedEngine = Effect.acquireRelease(
  Effect.sync(() => createEngine()),
  (engine) => Effect.promise(() => engine.close()),
);

const playDue = ({
  engine,
  origin,
  next,
  position,
}: Readonly<{ engine: Engine; origin: number; next: number; position: number }>): number => {
  const due = Arr.takeWhile(
    Arr.drop(scheduled, next),
    ({ note }) => note.start <= position + LOOKAHEAD,
  );
  for (const hit of due) {
    play(engine)({ ...hit, at: origin + hit.note.start });
  }
  return next + due.length;
};

/** @stability experimental */
export const playFrom = (from: number): Stream.Stream<number> =>
  Stream.unwrap(
    Effect.gen(function* startPlayback() {
      const engine = yield* scopedEngine;
      const origin = engine.now() + LEAD_IN - from;
      const cursor = yield* Ref.make(firstFrom(from));
      const step = Effect.gen(function* step() {
        const position = engine.now() - origin;
        const next = yield* Ref.get(cursor);
        yield* Ref.set(cursor, playDue({ engine, origin, next, position }));
        return position;
      });
      return Stream.tick(TICK).pipe(
        Stream.mapEffect(() => step),
        Stream.takeUntil((position) => position >= song.length),
      );
    }),
  );
