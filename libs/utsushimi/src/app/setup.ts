import { Option, pipe } from "effect";

import {
  EYE_TUNE_TABLE,
  Hair,
  PARAM_TABLE,
  Tables,
  TUNE_TABLE,
  USER_TABLE,
} from "#/entities/rig/index.ts";
import type { Avatar } from "#/entities/rig/index.ts";
import { Director } from "#/features/drive-avatar/index.ts";
import type { Renderer, View } from "#/shared/gl/index.ts";
import { Puppet } from "#/widgets/avatar/index.ts";

import type { ViewerQuery } from "./query.ts";

const VIEW = { cx: 1500, cy: 1010, half: 1060, zoom: 1 };
const NOTHING: Readonly<Record<string, number>> = {};

const UNSET = 0;

const own = (value: Option.Option<number>, fallback: number): number =>
  pipe(
    value,
    Option.filter((found) => found !== UNSET),
    Option.getOrElse(() => fallback),
  );

const viewOf = (avatar: Avatar, query: ViewerQuery): View => {
  const model = Option.fromNullishOr(avatar.spec.view);
  const field = (key: "cx" | "cy" | "zoom"): Option.Option<number> =>
    pipe(
      model,
      Option.flatMap((view) => Option.fromNullishOr(view[key])),
    );
  return {
    cx: Option.getOrElse(query.view.cx, () => own(field("cx"), VIEW.cx)),
    cy: Option.getOrElse(query.view.cy, () => own(field("cy"), VIEW.cy)),
    half: VIEW.half / Option.getOrElse(query.view.zoom, () => own(field("zoom"), VIEW.zoom)),
  };
};

export interface Staged {
  readonly director: Director;
  readonly puppet: Option.Option<Puppet>;
}

const stage = (
  avatar: Avatar,
  parts: {
    readonly query: ViewerQuery;
    readonly renderer: Readonly<Renderer>;
    readonly draw: () => number;
  },
): Staged => {
  const { spec } = avatar;
  const { query, draw } = parts;
  const tune = { ...Tables.resolve(TUNE_TABLE, spec.tune ?? NOTHING), ...query.tune };
  const eyeTune = Tables.resolve(EYE_TUNE_TABLE, spec.eyeTune ?? NOTHING);
  const user = Tables.resolve(USER_TABLE, NOTHING);
  const hair = new Hair(draw);
  const director = new Director({
    spec,
    draw,
    mode: query.mode,
    defaults: Tables.resolve(PARAM_TABLE, spec.params ?? NOTHING),
    tune,
    eyeTune,
    user,
    params: query.params,
    expression: query.expression,
    vowel: query.vowel,
    talkDemo: query.talkDemo,
    lipDemo: query.lipDemo,
  });
  const puppet = Puppet.make({
    avatar,
    renderer: parts.renderer,
    director,
    tune,
    eyeTune,
    user,
    hair,
    view: viewOf(avatar, query),
    showHair: query.showHair,
  });
  return { director, puppet };
};

export const Stage = { stage };
