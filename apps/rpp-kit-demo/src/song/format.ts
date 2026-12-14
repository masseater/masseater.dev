import { String as Str } from "effect";

import { song } from "./song.ts";

/** @hime5 rpp-kit-demo.format.percent */
const PERCENT = 100;

/** @hime5 rpp-kit-demo.format.seconds-per-minute */
const SECONDS_PER_MINUTE = 60;

/** @hime5 rpp-kit-demo.format.seconds-width */
const SECONDS_WIDTH = 2;

/** @hime5 rpp-kit-demo.format.origin */
const ORIGIN = 0;

export const percentOf = (time: number): string => `${String((time / song.length) * PERCENT)}%`;

export const clockOf = (time: number): string => {
  const whole = Math.max(ORIGIN, Math.floor(time));
  const seconds = Str.padStart(SECONDS_WIDTH, "0")(String(whole % SECONDS_PER_MINUTE));
  return `${String(Math.floor(whole / SECONDS_PER_MINUTE))}:${seconds}`;
};

/** @hime5 rpp-kit-demo.format.tracks */
const TRACKS = [
  "track-1",
  "track-2",
  "track-3",
  "track-4",
  "track-5",
  "track-6",
  "track-7",
  "track-8",
] as const;

/** @hime5 rpp-kit-demo.format.track */
export type TrackSeries = (typeof TRACKS)[number];

export const seriesOf = (index: number): TrackSeries => TRACKS[index % TRACKS.length] ?? "track-1";
