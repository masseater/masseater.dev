import { arpsOf } from "./arps.ts";
import { bassOf } from "./bass.ts";
import { padOf } from "./pad.ts";
import { runsOf } from "./runs.ts";
import type { Voiced } from "./score.ts";
import type { Section } from "./sections.ts";
import type { Harmony } from "./segments.ts";

/** @hime5 nembrook.render-medley.accompany.backing */
export interface Backing {
  readonly harmony: Harmony;
  readonly sections: readonly Section[];
  readonly hot: ReadonlySet<number>;
  readonly bars: number;
  readonly end: number;
}

export const accompanimentOf = (backing: Backing): readonly Voiced[] => [
  ...bassOf(backing.harmony, backing.bars),
  ...padOf(backing.harmony),
  ...arpsOf({ harmony: backing.harmony, hot: backing.hot }, backing.end),
  ...runsOf(
    {
      harmony: backing.harmony,
      sections: backing.sections,
      hot: backing.hot,
      bars: backing.bars,
    },
    backing.end,
  ),
];
