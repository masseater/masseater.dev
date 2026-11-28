import { Option, Record as Rec, String as Str, pipe } from "effect";

import { FACE, NONE } from "#/shared/gl/index.ts";
import { Branch } from "#/shared/lib/branch.ts";
import { TWO, ZERO } from "#/shared/lib/consts.ts";

import { BodyParts } from "./body-part.ts";
import { EyeParts } from "./eye-part.ts";
import type { Part, Scene } from "./part.ts";
import type { Layer } from "./spec.ts";

const IRIS_DIFF = /ハート|しいたけ|ぐるぐる|闇/u;
const BARE_DIFF = /汗|涙/u;
const SIDE_SUFFIX = /[RL]$/u;

const attachedToEye = (scene: Scene, key: string): boolean =>
  pipe(
    Option.fromNullishOr(scene.spec.diffAttach),
    Option.flatMap(Rec.get(key)),
    Option.exists((side) => side === "eye"),
  );

const diffBase = (scene: Scene, layer: Layer, key: string): Part => {
  if (IRIS_DIFF.test(layer.name)) {
    const right = layer.left + layer.width / TWO < scene.rig.head.centerX;
    return EyeParts.eyePart(scene, layer, Branch.pick(right, "R", "L"));
  }
  if (attachedToEye(scene, key)) {
    return EyeParts.eyeFollowPart(scene, NONE);
  }
  return BodyParts.skinPart(scene.rig, Branch.pick(BARE_DIFF.test(layer.name), NONE, FACE));
};

const diffPart = (scene: Scene, layer: Layer): Part => {
  const key = pipe(layer.name, Str.replace(SIDE_SUFFIX, ""));
  const base = diffBase(scene, layer, key);
  const weight = (): number => scene.diffs.get(key) ?? ZERO;
  const blush = key === "赤面";
  return {
    ...base,
    alpha: (): number => {
      if (blush) {
        return base.alpha() * Math.max(weight(), scene.face.cheek);
      }
      return base.alpha() * weight();
    },
    diff: Option.some(key),
  };
};

export const DiffParts = { diffPart };
