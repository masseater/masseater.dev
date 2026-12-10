import type { LiveMix } from "@masseater.dev/daw-view";
import type { PluginArgument, Song } from "@r_masseater/fumx";
import type { Effect, Option, Scope } from "effect";

import type { Lane } from "#/daw/index.ts";
import type { Bus, Ledger, Placement, Stem } from "#/studio/index.ts";

/** @hime5 fumx-studio.plugin.plugin.samples */
export type Samples = Readonly<Record<string, Float32Array>>;

/** @hime5 fumx-studio.plugin.plugin.voice-request */
export interface VoiceRequest {
  readonly pitch: Option.Option<number>;
  readonly args: readonly PluginArgument[];
  readonly samples: Samples;
}

/** @hime5 fumx-studio.plugin.plugin.voice */
export interface Voice {
  readonly sound: Float32Array;
  readonly label: string;
  readonly midi: Option.Option<number>;
}

/** @hime5 fumx-studio.plugin.plugin.instrument-plugin */
export interface InstrumentPlugin {
  readonly kind: "instrument";
  readonly voice: (request: VoiceRequest) => Voice;
}

/** @hime5 fumx-studio.plugin.plugin.played-event */
export interface PlayedEvent {
  readonly source: string;
  readonly time: number;
  readonly placement: Placement;
  readonly args: readonly PluginArgument[];
}

/** @hime5 fumx-studio.plugin.plugin.played-track */
export interface PlayedTrack {
  readonly name: string;
  readonly bus: Bus;
  readonly events: readonly PlayedEvent[];
}

/** @hime5 fumx-studio.plugin.plugin.mix-request */
export interface MixRequest {
  readonly song: Song;
  readonly frames: number;
  readonly samples: Samples;
  readonly bus: (track: string) => Option.Option<Bus>;
  readonly play: (track: string) => readonly PlayedEvent[];
  readonly playInto: (bus: Bus) => (track: string) => readonly PlayedEvent[];
  readonly args: readonly PluginArgument[];
  readonly log: Ledger;
  readonly progress: (share: number, label: string) => void;
  readonly parts: (
    keys: readonly string[],
  ) => (done: (key: string, stem: Stem) => void) => Effect.Effect<void>;
}

/** @hime5 fumx-studio.plugin.plugin.gain-stage */
export interface GainStage {
  readonly kind: "gain";
  readonly curve: Float32Array<ArrayBuffer>;
  readonly every: number;
}

/** @hime5 fumx-studio.plugin.plugin.clip-stage */
export interface ClipStage {
  readonly kind: "clip";
  readonly threshold: number;
  readonly knee: number;
}

/** @hime5 fumx-studio.plugin.plugin.stage */
export type Stage = GainStage | ClipStage;

/** @hime5 fumx-studio.plugin.plugin.mixed-stem */
export interface MixedStem {
  readonly name: string;
  readonly left: Float32Array<ArrayBuffer>;
  readonly right: Float32Array<ArrayBuffer>;
}

/** @hime5 fumx-studio.plugin.plugin.mix */
export interface Mix {
  readonly left: Float32Array<ArrayBuffer>;
  readonly right: Float32Array<ArrayBuffer>;
  readonly stems: readonly MixedStem[];
  readonly stages: readonly Stage[];
  readonly lanes: Readonly<Record<string, Lane>>;
  readonly live: Option.Option<LiveMix>;
}

/** @hime5 fumx-studio.plugin.plugin.mix-plugin */
export interface MixPlugin {
  readonly kind: "mix";
  readonly mix: (request: MixRequest) => Effect.Effect<Mix, never, Scope.Scope>;
  readonly part?: (request: MixRequest) => (key: string) => Stem;
}

/** @hime5 fumx-studio.plugin.plugin.fumx-plugin */
export type FumxPlugin = InstrumentPlugin | MixPlugin;

/** @hime5 fumx-studio.plugin.plugin.plugins */
export type Plugins = Readonly<Record<string, FumxPlugin>>;
