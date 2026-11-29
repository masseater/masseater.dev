import type { Effect, Option } from "effect";

import type { AvatarSpec, Phys } from "#/entities/rig/index.ts";
import type { Director, LipReading } from "#/features/drive-avatar/index.ts";
import type { ModelKeys, Tuning, ViewKnob } from "#/features/keep-settings/index.ts";
import type { LipControls } from "#/features/sync-lips/index.ts";
import type { Knobs } from "#/shared/lib/knobs.ts";
import type { Toggle } from "#/shared/lib/toggle.ts";
import type { Vowel } from "#/shared/lib/vowels.ts";

export type CameraStart =
  | { readonly state: "ready" }
  | { readonly state: "busy" }
  | { readonly state: "failed"; readonly reason: string };

export interface SenseControls {
  readonly micOn: boolean;
  readonly cameraReady: boolean;
  readonly reading: Option.Option<LipReading>;
  readonly startMic: Effect.Effect<Option.Option<string>>;
  readonly stopMic: () => void;
  readonly calibrate: (vowel: Vowel, millis: number) => Effect.Effect<boolean>;
  readonly startCamera: (video: HTMLVideoElement) => Effect.Effect<CameraStart>;
}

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

export interface PanelView {
  readonly root: HTMLElement;
  readonly camera: HTMLVideoElement;
  readonly status: (text: string) => void;
}
