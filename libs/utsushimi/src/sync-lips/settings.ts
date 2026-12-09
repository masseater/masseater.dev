import { Array as Arr, Option, Record as Rec, Schema, pipe } from "effect";

import { Storage } from "#/storage.ts";

import { DEFAULT_SETTINGS, LipControls } from "./vowels.ts";
import type { Centers, Formants } from "./vowels.ts";

/** @hime5 utsushimi.settings.slot */
const SLOT = "keshin2d.lipsync.v1";

/** @hime5 utsushimi.settings.pair */
const Pair = Schema.Tuple([Schema.Finite, Schema.Finite]);

/** @hime5 utsushimi.settings.centers-schema */
const CentersSchema = Schema.Record(Schema.String, Pair).pipe(Schema.OptionFromNullOr);

/** @hime5 utsushimi.settings.saved */
const Saved = Schema.Struct({
  gate: Schema.optional(Schema.Finite),
  gain: Schema.optional(Schema.Finite),
  scale: Schema.optional(Schema.Finite),
  centers: Schema.optional(CentersSchema),
});

type SavedLip = typeof Saved.Type;

const centersOf = (saved: SavedLip): Centers =>
  pipe(
    Option.fromNullishOr(saved.centers),
    Option.flatten,
    Option.map(Rec.map(([first, second]) => ({ first, second }))),
    Option.getOrElse((): Centers => ({})),
  );

const loadLip = (): LipControls => {
  const saved = Option.getOrElse(Storage.read(SLOT, Saved), (): SavedLip => ({}));
  return new LipControls({
    gate: saved.gate ?? DEFAULT_SETTINGS.gate,
    gain: saved.gain ?? DEFAULT_SETTINGS.gain,
    scale: saved.scale ?? DEFAULT_SETTINGS.scale,
    centers: centersOf(saved),
  });
};

const hasCenters = (centers: Centers): boolean => Arr.isArrayNonEmpty(Rec.keys(centers));

const pairOf = (center: Formants): readonly [number, number] => [center.first, center.second];

const pairsOf = (centers: Centers): Readonly<Record<string, readonly [number, number]>> =>
  pipe(centers, Rec.map(pairOf));

const saveLip = (lip: LipControls): Option.Option<string> =>
  Storage.write(SLOT, Saved, {
    gate: lip.gate,
    gain: lip.gain,
    scale: lip.scale,
    centers: pipe(Option.liftPredicate(lip.centers, hasCenters), Option.map(pairsOf)),
  });

/** @hime5 utsushimi.settings.lip-saved */
export const LipSaved = { load: loadLip, save: saveLip };
