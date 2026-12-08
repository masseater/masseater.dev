import { Array as Arr, Option, Record as Rec, pipe } from "effect";

import { TUNE_LABELS } from "#/control-panel/labels.ts";
import type { TuneKey } from "#/keep-settings/index.ts";
import { TUNE_TABLE } from "#/rig/index.ts";

import type { KnobSpecs } from "./knob-board.ts";
import type { SliderSpec } from "./sliders.ts";

/** @hime5 utsushimi.tune-specs.keys */
const keys: readonly TuneKey[] = Rec.keys(TUNE_TABLE);

const specs = (list: readonly TuneKey[], step: Option.Option<number>): KnobSpecs<TuneKey> =>
  pipe(
    list,
    Arr.map((key) => {
      const spec: SliderSpec = { label: TUNE_LABELS[key], ...TUNE_TABLE[key] };
      return [
        key,
        Option.match(step, { onNone: () => spec, onSome: (found) => ({ ...spec, step: found }) }),
      ] as const;
    }),
  );

/** @hime5 utsushimi.tune-specs.tune-specs */
export const TuneSpecs = { keys, specs };
