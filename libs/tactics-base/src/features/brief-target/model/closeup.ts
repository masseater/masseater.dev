import { Vector3 } from "three";
import type { Texture } from "three";

import { createPlant, idleOf, specOf } from "#/entities/facility/index.ts";
import type { FacilityKind, Idle, Plant } from "#/entities/facility/index.ts";
import type { Paints } from "#/shared/lib/paints.ts";

import type { Studio } from "./studio.ts";

export type Viewing = Readonly<{
  kind: FacilityKind;
  accent: string;
  size: Readonly<{ width: number; height: number }>;
  time: number;
}>;

type Model = Readonly<{ plant: Plant; idle: Idle }>;

const VIEW = { yaw: -30, pitch: 12, centre: 0.46, half: 0.62, wide: 0.6, threshold: 0.12 } as const;
const HANGAR_YAW = 32;
const PACE = 2;
const TICKS = 10;
const MIDDLE = 0;

const yawOf = (kind: FacilityKind): number => {
  if (kind === "hangar") {
    return HANGAR_YAW;
  }
  return VIEW.yaw;
};

const halfOf = ({ kind, size }: Viewing): number => {
  const { height, hit, scale } = specOf(kind);
  const [width = MIDDLE] = hit.size;
  return Math.max(height * VIEW.half, (width * scale * VIEW.wide * size.height) / size.width);
};

export const createCloseUp = (studio: Studio, paints: Paints): ((viewing: Viewing) => Texture) => {
  const models = new Map<FacilityKind, Model>();
  const modelOf = (kind: FacilityKind): Model => {
    const plant = createPlant(kind, paints);
    return { plant, idle: idleOf(plant, PACE) };
  };
  return (viewing) => {
    const { plant, idle } = models.getOrInsertComputed(viewing.kind, modelOf);
    idle({ time: viewing.time, tick: Math.floor(viewing.time * TICKS), alert: "watched" });
    return studio.shoot({
      sitter: plant.group,
      padded: false,
      angle: {
        yaw: yawOf(viewing.kind),
        pitch: VIEW.pitch,
        at: new Vector3(MIDDLE, specOf(viewing.kind).height * VIEW.centre, MIDDLE),
        half: halfOf(viewing),
      },
      size: viewing.size,
      accent: viewing.accent,
      threshold: VIEW.threshold,
    });
  };
};
