import type { Effect, Option } from "effect";

import type { Director, LipReading } from "#/drive-avatar/index.ts";
import type { ModelKeys, Tuning, ViewKnob } from "#/keep-settings/index.ts";
import type { Knobs } from "#/knobs.ts";
import type { AvatarSpec, Phys } from "#/rig/index.ts";
import type { LipControls } from "#/sync-lips/index.ts";
import type { Toggle } from "#/toggle.ts";
import type { Vowel } from "#/vowels.ts";

/** @hime5 utsushimi.parts.camera-start */
export type CameraStart =
  | { readonly state: "ready" }
  | { readonly state: "busy" }
  | { readonly state: "failed"; readonly reason: string };

/** @hime5 utsushimi.parts.sense-controls */
export interface SenseControls {
  readonly micOn: boolean;
  readonly cameraReady: boolean;
  readonly reading: Option.Option<LipReading>;
  readonly startMic: Effect.Effect<Option.Option<string>>;
  readonly stopMic: () => void;
  readonly calibrate: (vowel: Vowel, millis: number) => Effect.Effect<boolean>;
  readonly startCamera: (video: HTMLVideoElement) => Effect.Effect<CameraStart>;
}

/** @hime5 utsushimi.parts.panel-query */
export interface PanelQuery {
  readonly assets: string;
  readonly open: readonly string[];
  readonly bg: Option.Option<string>;
  readonly pure: boolean;
  readonly kept: Readonly<Record<string, string>>;
  readonly fixedView: boolean;
  readonly direction: Option.Option<number>;
  readonly vowel: Option.Option<Vowel>;
  readonly mic: boolean;
}

/** @hime5 utsushimi.parts.panel-parts */
export interface PanelParts {
  readonly model: string;
  readonly spec: AvatarSpec;
  readonly director: Director;
  readonly tuning: Tuning;
  readonly physics: readonly Phys[];
  readonly diffKeys: readonly string[];
  readonly view: Knobs<ViewKnob>;
  readonly showHair: Toggle;
  readonly keys: ModelKeys;
  readonly lip: LipControls;
  readonly senses: SenseControls;
  readonly query: PanelQuery;
  readonly canvas: HTMLCanvasElement;
}

/** @hime5 utsushimi.parts.panel-view */
export interface PanelView {
  readonly root: HTMLElement;
  readonly camera: HTMLVideoElement;
  readonly status: (text: string) => void;
}
