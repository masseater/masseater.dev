import { Array as Arr, Option, Record as Rec, pipe } from "effect";

import { TUNE_TABLE } from "#/entities/rig/index.ts";
import type { TuneKey } from "#/features/keep-settings/index.ts";
import { TUNE_LABELS } from "#/widgets/control-panel/model/labels.ts";

import type { KnobSpecs } from "./knob-board.ts";
import type { SliderSpec } from "./sliders.ts";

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

export const TuneSpecs = { keys, specs };
