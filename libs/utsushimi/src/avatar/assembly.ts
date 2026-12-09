import { Option, pipe } from "effect";

import { Accessories, Physics, Pins } from "#/rig/index.ts";
import type {
  AvatarSpec,
  Builder,
  Deform,
  EyeTune,
  Final,
  Hair,
  Layer,
  Params,
  Rig,
  ShapeMod,
  Tune,
  UserTaste,
} from "#/rig/index.ts";

import { FaceState } from "./face.ts";
import { Features } from "./features.ts";
import type { FaceFeatures } from "./features.ts";
import { Layouts } from "./layout.ts";
import type { Layout, Masks } from "./layout.ts";
import { Rigging } from "./rig.ts";
import type { BuiltRig } from "./rig.ts";
import { Stir } from "./stir.ts";

/** @hime5 utsushimi.assembly.assembly-setup */
export interface AssemblySetup {
  readonly spec: AvatarSpec;
  readonly tune: Tune;
  readonly eyeTune: EyeTune;
  readonly user: UserTaste;
  readonly hair: Hair;
  readonly current: Readonly<Params>;
  readonly diffs: ReadonlyMap<string, number>;
  readonly mouthShapes: ReadonlyMap<string, ShapeMod>;
}

/** @hime5 utsushimi.assembly.assembly */
export interface Assembly {
  readonly built: BuiltRig;
  readonly physics: Physics;
  readonly features: FaceFeatures;
  readonly face: FaceState;
  readonly stir: Stir;
  readonly layout: Layout;
  readonly masks: Masks;
}

const byNameOf = (spec: AvatarSpec): ReadonlyMap<string, Layer> => {
  const byName = new Map<string, Layer>();
  for (const layer of spec.layers) {
    byName.set(layer.name, layer);
  }
  return byName;
};

const builderOf = (
  setup: AssemblySetup,
  parts: { readonly rig: Rig; readonly features: FaceFeatures; readonly face: Readonly<Final> },
): { readonly builder: Builder; readonly physics: Physics } => {
  const { spec } = setup;
  const { rig } = parts;
  const byName = byNameOf(spec);
  const clumps = new Map<string, Deform>();
  const frames = { clumps, hasClumps: rig.hasClumps };
  const physics = new Physics(spec.physics ?? [], byName);
  const pins = new Pins(rig, { spec, byName, frames });
  const builder: Builder = {
    scene: {
      rig,
      spec,
      byName,
      face: parts.face,
      diffs: setup.diffs,
      eyes: parts.features.eyes,
      brows: parts.features.brows,
      nose: parts.features.nose,
      eyeTune: setup.eyeTune,
      user: setup.user,
    },
    physics,
    accessories: new Accessories(rig, { physics, pins, frames }),
    pins,
    register: (name, deform) => {
      clumps.set(name, deform);
    },
  };
  return { builder, physics };
};

const assemble = (setup: AssemblySetup): Option.Option<Assembly> => {
  const built = Rigging.build(setup);
  const face = new FaceState(setup.current);
  return pipe(
    Features.build({
      head: built.head,
      spec: setup.spec,
      byName: byNameOf(setup.spec),
      mouthShapes: setup.mouthShapes,
    }),
    Option.flatMap((features) => {
      const { builder, physics } = builderOf(setup, { rig: built.rig, features, face: face.face });
      const layout = Layouts.compose(builder);
      const stir = new Stir({ head: built.head, hair: built.hair, physics, eyes: features.eyes });
      return Option.map(Layouts.masksOf(layout), (masks) => ({
        built,
        physics,
        features,
        face,
        stir,
        layout,
        masks,
      }));
    }),
  );
};

/** @hime5 utsushimi.assembly.assemblies */
export const Assemblies = { assemble };
