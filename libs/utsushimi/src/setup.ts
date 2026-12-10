import { Array as Arr, Option, Record as Rec, pipe } from "effect";

import { Puppet } from "#/avatar/index.ts";
import { Director } from "#/drive-avatar/index.ts";
import type { Renderer } from "#/gl/index.ts";
import { Keys, Restore, Screen, Tunings } from "#/keep-settings/index.ts";
import type { ModelKeys, Shapes, Tuning, ViewKnob } from "#/keep-settings/index.ts";
import { Knobs } from "#/knobs.ts";
import {
  EYE_TUNE_TABLE,
  Hair,
  PARAM_TABLE,
  Tables,
  TUNE_TABLE,
  USER_TABLE,
  shapeModOf,
} from "#/rig/index.ts";
import type { Avatar, AvatarSpec, ShapeKnob } from "#/rig/index.ts";
import { Toggle } from "#/toggle.ts";
import { VOWELS, vowelRecord } from "#/vowels.ts";
import type { Vowel } from "#/vowels.ts";

import type { ViewerQuery } from "./query.ts";

/** @hime5 utsushimi.setup.view */
const VIEW = { cx: 1500, cy: 1010, half: 1060, zoom: 1 };

/** @hime5 utsushimi.setup.nothing */
const NOTHING: Readonly<Record<string, number>> = {};

/** @hime5 utsushimi.setup.unset */
const UNSET = 0;

const own = (value: Option.Option<number>, fallback: number): number =>
  pipe(
    value,
    Option.filter((found) => found !== UNSET),
    Option.getOrElse(() => fallback),
  );

const viewOf = (avatar: Avatar, query: ViewerQuery): Knobs<ViewKnob> => {
  const model = Option.fromNullishOr(avatar.spec.view);
  const field = (key: "cx" | "cy" | "zoom"): Option.Option<number> =>
    pipe(
      model,
      Option.flatMap((view) => Option.fromNullishOr(view[key])),
    );
  return new Knobs<ViewKnob>({
    cx: Option.getOrElse(query.view.cx, () => own(field("cx"), VIEW.cx)),
    cy: Option.getOrElse(query.view.cy, () => own(field("cy"), VIEW.cy)),
    half: VIEW.half / Option.getOrElse(query.view.zoom, () => own(field("zoom"), VIEW.zoom)),
  });
};

const shapeOf = (spec: AvatarSpec, vowel: Vowel): Knobs<ShapeKnob> => {
  const given = pipe(
    Option.fromNullishOr(spec.keyMouthShapes),
    Option.flatMap(Rec.get(vowel)),
    Option.getOrElse(() => ({})),
  );
  return new Knobs<ShapeKnob>(shapeModOf(given));
};

const shapesOf = (spec: AvatarSpec): Shapes => vowelRecord((vowel) => shapeOf(spec, vowel));

const tuningOf = (spec: AvatarSpec, keys: ModelKeys, query: ViewerQuery): Tuning => {
  const tuning: Tuning = {
    tune: new Knobs(Tables.resolve(TUNE_TABLE, spec.tune ?? NOTHING)),
    eyeTune: new Knobs(Tables.resolve(EYE_TUNE_TABLE, spec.eyeTune ?? NOTHING)),
    user: new Knobs(Tables.resolve(USER_TABLE, NOTHING)),
    shapes: shapesOf(spec),
  };
  Tunings.loadTuning(keys, tuning, query.set);
  Restore.place(tuning.tune, query.tune);
  Tunings.loadEye(keys, tuning.eyeTune, { set: query.set, direct: query.eye });
  return tuning;
};

/** @hime5 utsushimi.setup.staged */
export interface Staged {
  readonly director: Director;
  readonly puppet: Option.Option<Puppet>;
  readonly tuning: Tuning;
  readonly keys: ModelKeys;
  readonly view: Knobs<ViewKnob>;
  readonly showHair: Toggle;
}

const directorOf = (
  avatar: Avatar,
  parts: { readonly query: ViewerQuery; readonly draw: () => number; readonly tuning: Tuning },
): Director => {
  const { spec } = avatar;
  const { query, tuning } = parts;
  return new Director({
    spec,
    draw: parts.draw,
    mode: query.mode,
    defaults: Tables.resolve(PARAM_TABLE, spec.params ?? NOTHING),
    tune: tuning.tune.values,
    eyeTune: tuning.eyeTune.values,
    user: tuning.user.values,
    params: query.params,
    expression: query.expression,
    vowel: query.vowel,
    talkDemo: query.talkDemo,
    lipDemo: query.lipDemo,
  });
};

/** @hime5 utsushimi.setup.puppet-parts */
interface PuppetParts {
  readonly renderer: Readonly<Renderer>;
  readonly director: Director;
  readonly tuning: Tuning;
  readonly hair: Hair;
  readonly view: Knobs<ViewKnob>;
  readonly showHair: Toggle;
}

const mouthShapesOf = (tuning: Tuning): ReadonlyMap<Vowel, Readonly<Record<ShapeKnob, number>>> =>
  new Map(
    pipe(
      VOWELS,
      Arr.map((vowel) => [vowel, tuning.shapes[vowel].values] as const),
    ),
  );

const puppetOf = (avatar: Avatar, parts: PuppetParts): Option.Option<Puppet> => {
  const { tuning } = parts;
  return Puppet.make({
    avatar,
    renderer: parts.renderer,
    director: parts.director,
    tune: tuning.tune.values,
    eyeTune: tuning.eyeTune.values,
    user: tuning.user.values,
    hair: parts.hair,
    view: parts.view.values,
    showHair: parts.showHair,
    mouthShapes: mouthShapesOf(tuning),
  });
};

const placedView = (
  avatar: Avatar,
  at: { readonly query: ViewerQuery; readonly keys: ModelKeys },
): Knobs<ViewKnob> => {
  const view = viewOf(avatar, at.query);
  if (!at.query.fixedView) {
    Screen.loadView(at.keys, view);
  }
  return view;
};

const restoreRig = (
  puppet: Option.Option<Puppet>,
  at: { readonly keys: ModelKeys; readonly tuning: Tuning; readonly set: ViewerQuery["set"] },
): void => {
  for (const made of Option.toArray(puppet)) {
    Tunings.loadUser(at.keys, { user: at.tuning.user, list: made.physics, set: at.set });
    Tunings.loadPhys(at.keys, made.physics, at.set);
  }
};

const stage = (
  avatar: Avatar,
  parts: {
    readonly query: ViewerQuery;
    readonly renderer: Readonly<Renderer>;
    readonly draw: () => number;
  },
): Staged => {
  const { query } = parts;
  const keys = Keys.of(query.model);
  const tuning = tuningOf(avatar.spec, keys, query);
  const view = placedView(avatar, { query, keys });
  const hair = new Hair(parts.draw);
  const director = directorOf(avatar, { query, draw: parts.draw, tuning });
  const showHair = new Toggle(query.showHair);
  const puppet = puppetOf(avatar, {
    renderer: parts.renderer,
    director,
    tuning,
    hair,
    view,
    showHair,
  });
  restoreRig(puppet, { keys, tuning, set: query.set });
  return { director, puppet, tuning, keys, view, showHair };
};

/** @hime5 utsushimi.setup.stage */
export const Stage = { stage };
