/** @hime5 rpp-kit.types.note */
export type Note = Readonly<{ pitch: number; velocity: number; start: number; duration: number }>;

/** @hime5 rpp-kit.types.source */
export type Source =
  | Readonly<{ kind: "midi"; notes: readonly Note[] }>
  | Readonly<{ kind: "audio"; file: string }>
  | Readonly<{ kind: "video"; file: string }>
  | Readonly<{ kind: "other"; type: string }>;

/** @hime5 rpp-kit.types.item */
export type Item = Readonly<{ name: string; position: number; length: number; source: Source }>;

/** @hime5 rpp-kit.types.fx-param */
export type FxParam = Readonly<{ slider: number; value: number | string }>;

/** @hime5 rpp-kit.types.fx-state */
export type FxState = Readonly<{ guid: string; bypass: boolean; offline: boolean }>;

/** @hime5 rpp-kit.types.fx */
export type Fx =
  | (FxState & Readonly<{ kind: "js"; file: string; params: readonly FxParam[] }>)
  | (FxState & Readonly<{ kind: "other"; type: string }>);

/** @hime5 rpp-kit.types.track */
export type Track = Readonly<{
  index: number;
  guid: string;
  name: string;
  items: readonly Item[];
  fx: readonly Fx[];
}>;

/** @hime5 rpp-kit.types.marker */
export type Marker = Readonly<{ id: number; name: string; time: number }>;

/** @hime5 rpp-kit.types.region */
export type Region = Readonly<{ id: number; name: string; start: number; end: number }>;

/** @hime5 rpp-kit.types.section */
export type Section = Readonly<{ name: string; start: number; end: number }>;

/** @hime5 rpp-kit.types.tempo */
export type Tempo = Readonly<{ bpm: number; numerator: number; denominator: number }>;

/** @hime5 rpp-kit.types.tempo-point */
export type TempoPoint = Readonly<{
  time: number;
  bpm: number;
  numerator: number;
  denominator: number;
  shape: "square" | "linear";
}>;

/** @hime5 rpp-kit.types.song */
export type Song = Readonly<{
  tempo: Tempo;
  tempoMap: readonly TempoPoint[];
  sampleRate: number;
  length: number;
  markers: readonly Marker[];
  regions: readonly Region[];
  sections: readonly Section[];
  tracks: readonly Track[];
}>;
