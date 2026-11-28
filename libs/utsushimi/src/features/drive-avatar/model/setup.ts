import type { Option } from "effect";

import type { AvatarSpec, EyeTune, Params, Tune, UserTaste } from "#/entities/rig/index.ts";
import type { Vowel } from "#/shared/lib/vowels.ts";

export type Mode = "mouse" | "demo" | "camera" | "manual";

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
