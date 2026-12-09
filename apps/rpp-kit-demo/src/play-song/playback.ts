import { Option, Schema } from "effect";
import { UiSchema } from "effect/ui";

import { song } from "#/song/index.ts";

/** @hime5 rpp-kit-demo.playback.start */
const START = 0;

/** @hime5 rpp-kit-demo.playback.next */
const NEXT = 1;

/**
 * @hime5 rpp-kit-demo.playback.run
 * @stability experimental
 */
export const Run = Schema.Struct({ id: Schema.Int, from: Schema.Finite });

/** @stability experimental */
export type RunValue = typeof Run.Type;

/**
 * @hime5 rpp-kit-demo.playback.playback
 * @stability experimental
 */
export const Playback = Schema.Struct({
  run: Schema.Option(Run),
  position: Schema.Finite,
  runs: Schema.Int,
});

/** @stability experimental */
export type PlaybackValue = typeof Playback.Type;

/**
 * @hime5 rpp-kit-demo.playback.player-event
 * @stability experimental
 */
export const PlayerEvent = UiSchema.TaggedEnum({
  Ticked: { id: Schema.Int, position: Schema.Finite },
  Ended: { id: Schema.Int },
});

/** @stability experimental */
export type PlayerEventValue = typeof PlayerEvent.Type;

/**
 * @hime5 rpp-kit-demo.playback.stopped
 * @stability experimental
 */
export const STOPPED: PlaybackValue = { run: Option.none(), position: START, runs: START };

const begin = (playback: PlaybackValue, from: number): PlaybackValue => ({
  run: Option.some({ id: playback.runs + NEXT, from }),
  position: from,
  runs: playback.runs + NEXT,
});

/** @stability experimental */
export const isPlaying = (playback: PlaybackValue): boolean => Option.isSome(playback.run);

/** @stability experimental */
export const toggled = (playback: PlaybackValue): PlaybackValue => {
  if (isPlaying(playback)) {
    return { ...playback, run: Option.none() };
  }
  return begin(playback, playback.position);
};

/** @stability experimental */
export const sought = (playback: PlaybackValue, time: number): PlaybackValue => {
  if (isPlaying(playback)) {
    return begin(playback, time);
  }
  return { ...playback, position: time };
};

const isCurrent = (playback: PlaybackValue, id: number): boolean =>
  Option.exists(playback.run, (run) => run.id === id);

/** @stability experimental */
export const played = (playback: PlaybackValue, event: PlayerEventValue): PlaybackValue => {
  if (!isCurrent(playback, event.id)) {
    return playback;
  }
  return PlayerEvent.match(event, {
    Ticked: ({ position }) => ({ ...playback, position }),
    Ended: () => ({ ...playback, run: Option.none(), position: START }),
  });
};

/** @stability experimental */
export const eventAt = ({
  id,
  position,
}: Readonly<{ id: number; position: number }>): PlayerEventValue => {
  if (position >= song.length) {
    return PlayerEvent.Ended({ id });
  }
  return PlayerEvent.Ticked({ id, position });
};
