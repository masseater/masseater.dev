import { Mount } from "@effect/ui";
import { Option, Schema, Stream, pipe } from "effect";

import { Run, eventAt } from "#/features/play-song/model/playback.ts";
import type { PlayerEventValue, RunValue } from "#/features/play-song/model/playback.ts";
import { playFrom } from "#/features/play-song/model/player.ts";

const sameRun = Option.makeEquivalence((left: RunValue, right: RunValue) => left.id === right.id);

const playRun = ({ id, from }: RunValue): Stream.Stream<PlayerEventValue> =>
  pipe(
    playFrom(from),
    Stream.map((position) => eventAt({ id, position })),
  );

/** @stability experimental */
export const SongPlayer = Mount.makeStream(
  "SongPlayer",
  { args: { run: Schema.Option(Run) } },
  (_node: HTMLElement, _args, changes) =>
    pipe(
      changes,
      Stream.map(({ run }) => run),
      Stream.changesWith(sameRun),
      Stream.switchMap((run) => Option.match(run, { onNone: () => Stream.empty, onSome: playRun })),
    ),
);
