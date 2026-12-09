import { Vector3 } from "three";
import type { Texture } from "three";

import { createPlant, idleOf, specOf } from "#/facility/index.ts";
import type { FacilityKind, Idle, Plant } from "#/facility/index.ts";
import type { Paints } from "#/paints.ts";

import type { Studio } from "./studio.ts";

/** @hime5 tactics-base.closeup.viewing */
export type Viewing = Readonly<{
  kind: FacilityKind;
  accent: string;
  size: Readonly<{ width: number; height: number }>;
  time: number;
}>;

/** @hime5 tactics-base.closeup.model */
type Model = Readonly<{ plant: Plant; idle: Idle }>;

/** @hime5 tactics-base.closeup.view */
const VIEW = { yaw: -30, pitch: 12, centre: 0.46, half: 0.62, wide: 0.6, threshold: 0.12 } as const;

/** @hime5 tactics-base.closeup.hangar-yaw */
const HANGAR_YAW = 32;

/** @hime5 tactics-base.closeup.pace */
const PACE = 2;

/** @hime5 tactics-base.closeup.ticks */
const TICKS = 10;

/** @hime5 tactics-base.closeup.middle */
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
