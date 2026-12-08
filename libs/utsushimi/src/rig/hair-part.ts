import { Option, Record as Rec, pipe } from "effect";

import { FACE } from "#/gl/index.ts";

import { Clump } from "./clump.ts";
import type { Rig } from "./clump.ts";
import type { Deform } from "./hair.ts";
import { HairPose } from "./hair.ts";
import { PART_DEFAULTS } from "./part.ts";
import type { Part } from "./part.ts";
import type { ClumpSpec, Layer } from "./spec.ts";
import type { Shells, Surface } from "./surfaces.ts";

/** @hime5 utsushimi.hair-part.cell */
const CELL = { hair: 40, clump: 24, shadow: 40 };

/** @hime5 utsushimi.hair-part.back-shells */
const BACK_SHELLS: Readonly<Record<string, keyof Shells>> = {
  後頭部: "cap",
  後ろ髪2: "back2",
  後ろ髪1R: "back1",
  後ろ髪1L: "back1",
  横髪R: "side",
  横髪L: "side",
  下髪: "bun",
  お団子: "bun",
  アホ毛: "bun",
};

const backShell = (rig: Rig, name: string): Surface => {
  if (rig.hasClumps && name === "後頭部") {
    return rig.surfaces.shell.clumpBack;
  }
  const shell = pipe(
    BACK_SHELLS,
    Rec.get(name),
    Option.getOrElse((): keyof Shells => "back2"),
  );
  return rig.surfaces.shell[shell];
};

const rigidPart = (rig: Rig, surface: Surface): Part => ({
  ...PART_DEFAULTS,
  cell: CELL.hair,
  deform: HairPose.rigidHair(rig.head, surface),
});

const backHair = (rig: Rig, layer: Layer): Part => rigidPart(rig, backShell(rig, layer.name));

const frontHair = (rig: Rig): Part => {
  const { shell } = rig.surfaces;
  if (rig.hasClumps) {
    return rigidPart(rig, shell.clumpFront);
  }
  return rigidPart(rig, shell.bangs);
};

const shadowPart = (rig: Rig, layer: Layer): Part => ({
  ...PART_DEFAULTS,
  cell: CELL.shadow,
  first: FACE,
  deform: HairPose.bangsShadow(rig, layer),
});

const clumpPart = (
  rig: Rig,
  parts: {
    readonly layer: Layer;
    readonly clump: ClumpSpec;
    readonly register: (name: string, deform: Deform) => void;
  },
): Part => {
  const clump = new Clump(rig, parts);
  parts.register(parts.layer.name, clump.deform);
  return { ...PART_DEFAULTS, cell: CELL.clump, deform: clump.deform };
};

/** @hime5 utsushimi.hair-part.hair-parts */
export const HairParts = {
  backHair,
  frontHair,
  shadowPart,
  clumpPart,
};
