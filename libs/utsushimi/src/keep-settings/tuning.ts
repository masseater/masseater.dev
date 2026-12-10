import { Array as Arr, Option, Record as Rec, pipe } from "effect";

import type { Knobs } from "#/knobs.ts";
import { Num } from "#/num.ts";
import { EYE_TUNE_TABLE, PHYS_TABLE, SHAPE_TABLE, TUNE_TABLE, USER_TABLE } from "#/rig/index.ts";
import type { Phys, ShapeKnob } from "#/rig/index.ts";
import { Storage } from "#/storage.ts";
import { VOWELS } from "#/vowels.ts";
import type { Vowel } from "#/vowels.ts";

import type { ModelKeys } from "./keys.ts";
import { Restore } from "./restore.ts";
import { TableSchema, Values } from "./values.ts";
import type { Table } from "./values.ts";

export type TuneKey = keyof typeof TUNE_TABLE;
export type EyeKey = keyof typeof EYE_TUNE_TABLE;
export type UserKey = keyof typeof USER_TABLE;

/** @hime5 utsushimi.tuning.shapes */
export type Shapes = Readonly<Record<Vowel, Knobs<ShapeKnob>>>;

/** @hime5 utsushimi.tuning.tuning */
export interface Tuning {
  readonly tune: Knobs<TuneKey>;
  readonly eyeTune: Knobs<EyeKey>;
  readonly user: Knobs<UserKey>;
  readonly shapes: Shapes;
}

/** @hime5 utsushimi.tuning.names */
export type Names = Readonly<Record<string, string>>;
/** @hime5 utsushimi.tuning.numbers */
export type Numbers = Readonly<Record<string, number>>;

/** @hime5 utsushimi.tuning.phys-names */
export const PHYS_NAMES = { gain: "gain", stiffness: "k", damping: "c" } as const;

/** @hime5 utsushimi.tuning.shape-names */
export const SHAPE_NAMES = { open: "open", width: "width", offset: "y" } as const;

/** @hime5 utsushimi.tuning.phys-bounds */
const PHYS_BOUNDS = {
  gain: PHYS_TABLE.gain,
  stiffness: PHYS_TABLE.stiffness,
  damping: PHYS_TABLE.damping,
} as const;

/** @hime5 utsushimi.tuning.taste */
const TASTE = { taste: PHYS_TABLE.taste } as const;

const readTable = (key: string): Table =>
  Option.getOrElse(Storage.read(key, TableSchema), (): Table => ({}));

const inner = (table: Table, key: string): Table =>
  Values.tableOf(Option.getOrElse(Rec.get(table, key), (): unknown => ({})));

const renameEntry =
  (values: Numbers) =>
  ([from, to]: readonly [string, string]): readonly (readonly [string, number])[] =>
    Rec.get(values, from).pipe(
      Option.map((value) => [to, value] as const),
      Arr.fromOption,
    );

const swapEntry = ([from, to]: readonly [string, string]): readonly [string, string] => [to, from];

const renamedOut = (names: Names, values: Numbers): Numbers =>
  pipe(Rec.toEntries(names), Arr.flatMap(renameEntry(values)), Rec.fromEntries);

const renamedIn = (names: Names, values: Numbers): Numbers =>
  pipe(Rec.toEntries(names), Arr.map(swapEntry), Arr.flatMap(renameEntry(values)), Rec.fromEntries);

const eyeKey = (keys: ModelKeys, eyeTune: Knobs<EyeKey>): string =>
  keys.eye(Values.jsonOf(Rec.values(eyeTune.defaults)));

const physDefaults = (phys: Phys): readonly unknown[] => [
  phys.spec.id,
  phys.type,
  renamedOut(PHYS_NAMES, phys.tuning.defaults),
];

const physKey = (keys: ModelKeys, list: readonly Phys[]): string => {
  const defaults = pipe(list, Arr.map(physDefaults));
  return keys.phys(Values.jsonOf(defaults));
};

const fillShape = (shape: Knobs<ShapeKnob>, given: unknown): void => {
  Restore.fill(shape, SHAPE_TABLE, renamedIn(SHAPE_NAMES, Values.numbersOf(given)));
};

const loadTuning = (keys: ModelKeys, tuning: Tuning, set: Table): void => {
  Restore.fill(tuning.tune, TUNE_TABLE, Values.numbersOf(readTable(keys.tune)));
  Restore.fill(tuning.tune, TUNE_TABLE, Values.finiteOf(inner(set, "tune")));
  const saved = readTable(keys.shapes);
  const fromUrl = inner(set, "vowels");
  for (const vowel of VOWELS) {
    fillShape(tuning.shapes[vowel], inner(saved, vowel));
    fillShape(tuning.shapes[vowel], Values.finiteOf(inner(fromUrl, vowel)));
  }
};

const loadEye = (
  keys: ModelKeys,
  eyeTune: Knobs<EyeKey>,
  given: { readonly set: Table; readonly direct: Numbers },
): void => {
  const saved = readTable(eyeKey(keys, eyeTune));
  Restore.fill(eyeTune, EYE_TUNE_TABLE, Values.numbersOf(saved));
  Restore.place(eyeTune, given.direct);
  Restore.fill(eyeTune, EYE_TUNE_TABLE, Values.finiteOf(inner(given.set, "eye")));
};

const tasteFrom = (list: readonly Phys[], values: Numbers): void => {
  for (const phys of list) {
    Restore.fill(phys.tuning, TASTE, renamedOut({ [phys.spec.id]: "taste" }, values));
  }
};

const loadUser = (
  keys: ModelKeys,
  parts: { readonly user: Knobs<UserKey>; readonly list: readonly Phys[]; readonly set: Table },
): void => {
  const saved = readTable(keys.user);
  Restore.fill(parts.user, USER_TABLE, Values.numbersOf(saved));
  tasteFrom(parts.list, Values.numbersOf(inner(saved, "phys")));
  Restore.fill(parts.user, USER_TABLE, Values.finiteOf(inner(parts.set, "user")));
  tasteFrom(parts.list, Values.finiteOf(inner(parts.set, "uphys")));
};

const fillPhys = (phys: Phys, values: Numbers): void => {
  Restore.fill(phys.tuning, PHYS_BOUNDS, renamedIn(PHYS_NAMES, values));
};

const loadPhys = (keys: ModelKeys, list: readonly Phys[], set: Table): void => {
  const saved = readTable(physKey(keys, list));
  const fromUrl = inner(set, "phys");
  for (const phys of list) {
    fillPhys(phys, Values.numbersOf(inner(saved, phys.spec.id)));
    fillPhys(phys, Values.finiteOf(inner(fromUrl, phys.spec.id)));
  }
};

const write = (key: string, value: Table): Option.Option<string> =>
  Storage.write(key, TableSchema, value);

const saveTune = (keys: ModelKeys, tune: Knobs<TuneKey>): Option.Option<string> =>
  write(keys.tune, tune.values);

const saveEye = (keys: ModelKeys, eyeTune: Knobs<EyeKey>): Option.Option<string> =>
  write(eyeKey(keys, eyeTune), eyeTune.values);

const physEntry = (phys: Phys): readonly [string, Numbers] => [
  phys.spec.id,
  pipe(renamedOut(PHYS_NAMES, phys.tuning.values), Rec.map(Num.round2)),
];

const physOut = (list: readonly Phys[]): Table => pipe(list, Arr.map(physEntry), Rec.fromEntries);

const savePhys = (keys: ModelKeys, list: readonly Phys[]): Option.Option<string> =>
  write(physKey(keys, list), physOut(list));

const tasteEntry = (phys: Phys): readonly [string, number] => [
  phys.spec.id,
  phys.tuning.values.taste,
];

const saveUser = (
  keys: ModelKeys,
  parts: { readonly user: Knobs<UserKey>; readonly list: readonly Phys[] },
): Option.Option<string> =>
  write(keys.user, {
    phys: pipe(parts.list, Arr.map(tasteEntry), Rec.fromEntries),
    ...parts.user.values,
  });

const shapesOut = (shapes: Shapes): Table =>
  pipe(
    shapes,
    Rec.map((shape) => renamedOut(SHAPE_NAMES, shape.values)),
  );

const roundedShape = (shape: Knobs<ShapeKnob>): Numbers =>
  pipe(renamedOut(SHAPE_NAMES, shape.values), Rec.map(Num.round2));

const shapesRounded = (shapes: Shapes): Table => pipe(shapes, Rec.map(roundedShape));

const saveShapes = (keys: ModelKeys, shapes: Shapes): Option.Option<string> =>
  write(keys.shapes, shapesOut(shapes));

/** @hime5 utsushimi.tuning.tunings */
export const Tunings = {
  loadTuning,
  loadEye,
  loadUser,
  loadPhys,
  saveTune,
  saveEye,
  savePhys,
  saveUser,
  saveShapes,
  physOut,
  shapesRounded,
  renamedOut,
};
