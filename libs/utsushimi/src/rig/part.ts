import { Option, String as Str } from "effect";

import { ONE } from "#/consts.ts";
import { NONE } from "#/gl/index.ts";
import type { Selector } from "#/gl/index.ts";

import type { Rig } from "./clump.ts";
import type { Eye } from "./eye.ts";
import type { Group } from "./group.ts";
import type { Deform } from "./hair.ts";
import type { EyeSide } from "./key-eye-build.ts";
import type { AvatarSpec, Layer } from "./spec.ts";
import type { EyeTune, Params, UserTaste } from "./tables.ts";

export interface Part {
  readonly cell: number;
  readonly deform: Deform;
  readonly first: Selector;
  readonly second: Selector;
  readonly alpha: () => number;
  readonly lashFree: boolean;
  readonly diff: Option.Option<string>;
}

const opaque = (): number => ONE;

/** @hime5 utsushimi.part.part-defaults */
export const PART_DEFAULTS = {
  first: NONE,
  second: NONE,
  alpha: opaque,
  lashFree: false,
  diff: Option.none<string>(),
};

export type Final = Params & { mouthFormBase: number };

export interface Scene {
  readonly rig: Rig;
  readonly spec: AvatarSpec;
  readonly byName: ReadonlyMap<string, Layer>;
  readonly face: Readonly<Final>;
  readonly diffs: ReadonlyMap<string, number>;
  readonly eyes: Readonly<Record<EyeSide, Eye>>;
  readonly brows: Readonly<Record<EyeSide, Group>>;
  readonly nose: Group;
  readonly eyeTune: EyeTune;
  readonly user: UserTaste;
}

export const sideOfName = (name: string): EyeSide => {
  if (Str.endsWith("R")(name)) {
    return "R";
  }
  return "L";
};
