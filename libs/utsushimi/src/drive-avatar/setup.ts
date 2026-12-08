import type { Option } from "effect";

import type { AvatarSpec, EyeTune, Params, Tune, UserTaste } from "#/rig/index.ts";
import type { Vowel } from "#/vowels.ts";

/** @hime5 utsushimi.setup.mode-by-name */
export const MODE = { mouse: "mouse", demo: "demo", camera: "camera", manual: "manual" } as const;

/** @hime5 utsushimi.setup.modes */
const MODES = [MODE.mouse, MODE.demo, MODE.camera, MODE.manual] as const;

export type Mode = (typeof MODES)[number];

/** @hime5 utsushimi.setup.live-modes */
export const LIVE_MODES = [MODE.mouse, MODE.demo, MODE.camera] as const;

export interface DirectorSetup {
  readonly spec: AvatarSpec;
  readonly draw: () => number;
  readonly mode: Mode;
  readonly defaults: Readonly<Params>;
  readonly tune: Tune;
  readonly eyeTune: EyeTune;
  readonly user: UserTaste;
  readonly params: Readonly<Record<string, number>>;
  readonly expression: Option.Option<string>;
  readonly vowel: Option.Option<Vowel>;
  readonly talkDemo: boolean;
  readonly lipDemo: boolean;
}
