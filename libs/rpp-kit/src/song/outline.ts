import type { Option } from "effect";

import type { Param } from "./parse.ts";
import type { Marker, Song, Track } from "./types.ts";

/** @hime5 rpp-kit.outline.spanned */
export type Spanned = Readonly<{ value: number; param: Option.Option<Param> }>;

/** @hime5 rpp-kit.outline.marker-outline */
export type MarkerOutline = Readonly<{
  marker: Marker;
  name: Option.Option<Param>;
  time: Option.Option<Param>;
}>;

/** @hime5 rpp-kit.outline.track-outline */
export type TrackOutline = Readonly<{ track: Track; name: Option.Option<Param> }>;

/** @hime5 rpp-kit.outline.tempo-outline */
export type TempoOutline = Readonly<{ bpm: Spanned; numerator: Spanned; denominator: Spanned }>;

/** @hime5 rpp-kit.outline.song-outline */
export type SongOutline = Readonly<{
  song: Song;
  tempo: TempoOutline;
  markers: readonly MarkerOutline[];
  tracks: readonly TrackOutline[];
  files: readonly Param[];
}>;
