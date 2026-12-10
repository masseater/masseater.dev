import { Array as Arr, Option, pipe } from "effect";

import {
  EYE_SIDE,
  Eye,
  EyeSides,
  FaceGroups,
  KeyEye,
  KeyEyeBuild,
  KeyMouth,
  KeyMouths,
} from "#/rig/index.ts";
import type { AvatarSpec, EyeSide, Group, Head, Layer, ShapeMod } from "#/rig/index.ts";

/** @hime5 utsushimi.features.face-features */
export interface FaceFeatures {
  readonly eyes: Readonly<Record<EyeSide, Eye>>;
  readonly brows: Readonly<Record<EyeSide, Group>>;
  readonly nose: Group;
  readonly mouth: Group;
  readonly keyMouth: KeyMouth;
}

/** @hime5 utsushimi.features.feature-source */
export interface FeatureSource {
  readonly head: Head;
  readonly spec: AvatarSpec;
  readonly byName: ReadonlyMap<string, Layer>;
  readonly mouthShapes: ReadonlyMap<string, ShapeMod>;
}

/** @hime5 utsushimi.features.no-sharp */
const NO_SHARP = 0;

const curveOf = (spec: AvatarSpec, side: EyeSide): AvatarSpec["curves"]["eyeR"] => {
  if (side === EYE_SIDE.right) {
    return spec.curves.eyeR;
  }
  return spec.curves.eyeL;
};

const browOf = (spec: AvatarSpec, side: EyeSide): AvatarSpec["curves"]["browR"] => {
  if (side === EYE_SIDE.right) {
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

const keyMouthOf = (source: FeatureSource, group: Group): Option.Option<KeyMouth> => {
  const quads = KeyMouths.quadsOf(source.spec, source.byName);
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
          mods: source.mouthShapes,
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

/** @hime5 utsushimi.features.features */
export const Features = { build: buildFeatures };
