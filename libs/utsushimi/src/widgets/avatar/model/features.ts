import { Array as Arr, Option, Record as Rec, pipe } from "effect";

import {
  Eye,
  EyeSides,
  FaceGroups,
  KeyEye,
  KeyEyeBuild,
  KeyMouth,
  KeyMouths,
  shapeModOf,
} from "#/entities/rig/index.ts";
import type { AvatarSpec, EyeSide, Group, Head, Layer, VowelShape } from "#/entities/rig/index.ts";
import { VOWELS } from "#/shared/lib/vowels.ts";

export interface FaceFeatures {
  readonly eyes: Readonly<Record<EyeSide, Eye>>;
  readonly brows: Readonly<Record<EyeSide, Group>>;
  readonly nose: Group;
  readonly mouth: Group;
  readonly keyMouth: KeyMouth;
}

export interface FeatureSource {
  readonly head: Head;
  readonly spec: AvatarSpec;
  readonly byName: ReadonlyMap<string, Layer>;
}

const NO_SHARP = 0;

const curveOf = (spec: AvatarSpec, side: EyeSide): AvatarSpec["curves"]["eyeR"] => {
  if (side === "R") {
    return spec.curves.eyeR;
  }
  return spec.curves.eyeL;
};

const browOf = (spec: AvatarSpec, side: EyeSide): AvatarSpec["curves"]["browR"] => {
  if (side === "R") {
    return spec.curves.browR;
  }
  return spec.curves.browL;
};

const eyeOf = (source: FeatureSource, side: EyeSide): Option.Option<Eye> => {
  const curve = curveOf(source.spec, side);
  const count = curve.upper.length;
  return pipe(
    KeyEyeBuild.make({
      spec: source.spec,
      byName: source.byName,
      side,
      eye: { left: curve.xa, count },
    }),
    Option.map(
      (parts) =>
        new Eye(source.head, {
          side,
          curve,
          keyEye: new KeyEye(parts, count),
          lensLayer: Option.fromNullishOr(source.byName.get(`瞳ベース${side}`)),
        }),
    ),
  );
};

const vowelShapeOf = (spec: AvatarSpec, vowel: string): VowelShape =>
  pipe(
    Option.fromNullishOr(spec.keyMouthShapes),
    Option.flatMap(Rec.get(vowel)),
    Option.getOrElse(() => ({})),
  );

const keyMouthOf = (source: FeatureSource, group: Group): Option.Option<KeyMouth> => {
  const quads = KeyMouths.quadsOf(source.spec, source.byName);
  const mods = new Map(
    pipe(
      VOWELS,
      Arr.map((vowel) => [vowel, shapeModOf(vowelShapeOf(source.spec, vowel))] as const),
    ),
  );
  return pipe(
    quads,
    Arr.findFirst((quad) => quad.name === "closed"),
    Option.map(
      (closed) =>
        new KeyMouth({
          quads,
          closed,
          group,
          sharp: source.spec.mouthKeySharp ?? NO_SHARP,
          mods,
        }),
    ),
  );
};

const buildFeatures = (source: FeatureSource): Option.Option<FaceFeatures> => {
  const { head, spec } = source;
  const mouth = FaceGroups.mouthGroup(head, spec);
  const found = EyeSides.bySide((side) => eyeOf(source, side));
  return pipe(
    Option.all({
      eyes: Option.all(found),
      keyMouth: keyMouthOf(source, mouth),
    }),
    Option.map(({ eyes, keyMouth }) => ({
      eyes,
      brows: EyeSides.bySide((side) => FaceGroups.browGroup(head, browOf(spec, side))),
      nose: FaceGroups.noseGroup(head, spec),
      mouth,
      keyMouth,
    })),
  );
};

export const Features = { build: buildFeatures };
