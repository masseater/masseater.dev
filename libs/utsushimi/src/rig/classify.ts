import { Array as Arr, Option, Record as Rec, String as Str, pipe } from "effect";

import { FACE, NONE } from "#/gl/index.ts";

import { BodyParts } from "./body-part.ts";
import type { Builder } from "./builder.ts";
import { EyeParts } from "./eye-part.ts";
import { FixtureParts } from "./fixture-part.ts";
import { HairParts } from "./hair-part.ts";
import { PART_DEFAULTS, sideOfName } from "./part.ts";
import type { Part } from "./part.ts";
import type { Layer } from "./spec.ts";

/** @hime5 utsushimi.classify.rule */
type Rule = (builder: Builder, layer: Layer) => Option.Option<Part>;

/** @hime5 utsushimi.classify.nose-cell */
const NOSE_CELL = 6;

const when = (test: boolean, make: () => Part): Option.Option<Part> =>
  Option.map(Option.liftPredicate(test, Boolean), make);

const physRule: Rule = (builder, layer) =>
  pipe(
    builder.physics.of(layer.name),
    Option.map((phys) => FixtureParts.physPart(builder.accessories, phys)),
  );

const attachedToEye = (builder: Builder, name: string): boolean =>
  pipe(Option.fromNullishOr(builder.scene.spec.eyeAttach), Option.exists(Arr.contains(name)));

const eyeAttachRule: Rule = (builder, layer) =>
  when(attachedToEye(builder, layer.name), () => EyeParts.eyeFollowPart(builder.scene, FACE));

const pinRule: Rule = (builder, layer) => FixtureParts.pinPart(builder.pins, layer.name);

const clumpRule: Rule = (builder, layer) =>
  pipe(
    Option.fromNullishOr(builder.scene.spec.hairClumps),
    Option.flatMap(Rec.get(layer.name)),
    Option.map((clump) =>
      HairParts.clumpPart(builder.scene.rig, { layer, clump, register: builder.register }),
    ),
  );

/** @hime5 utsushimi.classify.path-rules */
const pathRules: Readonly<Record<string, Rule>> = {
  後ろ髪: (builder, layer) => Option.some(HairParts.backHair(builder.scene.rig, layer)),
  "頭/耳": (builder) => Option.some(BodyParts.earPart(builder.scene.rig)),
  "頭/顔/輪郭/前髪影": (builder, layer) =>
    Option.some(HairParts.shadowPart(builder.scene.rig, layer)),
  "頭/顔/輪郭": (builder, layer) =>
    Option.some(BodyParts.contourPart(builder.scene.rig, layer.name)),
  "頭/顔/鼻": (builder) =>
    Option.some({ ...PART_DEFAULTS, cell: NOSE_CELL, deform: builder.scene.nose.apply }),
  "頭/顔": (builder) => Option.some(BodyParts.skinPart(builder.scene.rig, NONE)),
  "頭/顔/眉毛": (builder, layer) =>
    Option.some(EyeParts.browPart(builder.scene, layer, sideOfName(layer.name))),
  "頭/前髪": (builder) => Option.some(HairParts.frontHair(builder.scene.rig)),
};

const neckComplete = (builder: Builder): boolean =>
  pipe(
    Option.fromNullishOr(builder.scene.spec.neck),
    Option.exists((neck) => neck.complete === true),
  );

const neckRule: Rule = (builder, layer) =>
  when(layer.name === "首", () => BodyParts.neckPart(builder.scene.rig, neckComplete(builder)));

const bodyRule: Rule = (builder, layer) =>
  when(Str.startsWith("カーディガン")(layer.path) || Str.startsWith("上半身")(layer.path), () =>
    BodyParts.bodyPart(builder.scene.rig),
  );

const pathRule: Rule = (builder, layer) =>
  pipe(
    pathRules,
    Rec.get(layer.path),
    Option.flatMap((rule) => rule(builder, layer)),
  );

const eyeRule: Rule = (builder, layer) =>
  pipe(
    ["R", "L"] as const,
    Arr.findFirst((side) => Str.startsWith(`頭/顔/瞳${side}`)(layer.path)),
    Option.map((side) => EyeParts.eyePart(builder.scene, layer, side)),
  );

/** @hime5 utsushimi.classify.rules */
const RULES: readonly Rule[] = [
  physRule,
  eyeAttachRule,
  pinRule,
  clumpRule,
  neckRule,
  bodyRule,
  pathRule,
  eyeRule,
];

const classify = (builder: Builder, layer: Layer): Option.Option<Part> =>
  pipe(
    RULES,
    Arr.findFirst((rule) => rule(builder, layer)),
  );

/** @hime5 utsushimi.classify.classify */
export const Classify = { classify };
