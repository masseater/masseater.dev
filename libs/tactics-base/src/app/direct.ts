import { MathUtils } from "three";

import { clearOverlay } from "#/entities/screen/index.ts";
import type { Board, Glow, Screen } from "#/entities/screen/index.ts";
import { createPad } from "#/entities/terrain/index.ts";
import type { Framing } from "#/entities/view/index.ts";
import {
  createBand,
  createCloseUp,
  createStudio,
  createWindow,
} from "#/features/brief-target/index.ts";
import type { Moment, Placement } from "#/features/brief-target/index.ts";

import type { Fit } from "./fit.ts";
import { glowOf, momentOf } from "./focus.ts";
import type { Focus } from "./focus.ts";
import type { Set } from "./set.ts";
import { poseTroop } from "./troop.ts";

export type Cue = Readonly<{ glow: Glow; overlaid: boolean }>;

export type Take = Readonly<{ fit: Fit; framing: Framing; time: number }>;

export type Director = (take: Take) => Cue;

export type Company = Readonly<{
  screen: Screen;
  set: Set;
  still: boolean;
  focus: () => Focus;
  place: (placement: Placement) => void;
}>;

type Scene = Readonly<{ focus: Focus; board: Board; moment: Moment }>;

const HIDDEN: Placement = { status: "hidden" };

export const createDirector = ({ screen, set, still, focus, place }: Company): Director => {
  const studio = createStudio(screen, createPad(set.paints.gradient));
  const band = createBand(screen, studio, set.paints);
  const pane = createWindow(screen, createCloseUp(studio, set.paints));
  const brief = ({ focus: chosen, board, moment }: Scene): Placement => {
    if (chosen.status !== "selected") {
      return HIDDEN;
    }
    if (chosen.target.form === "unit") {
      return { status: "band", ...band({ sitter: chosen.target, board, moment }) };
    }
    const showing = { fixture: chosen.target, board, moment, camera: set.camera };
    return { status: "window", ...pane(showing) };
  };
  return ({ fit, framing, time }) => {
    const now = focus();
    const moment = momentOf(now, time, still);
    poseTroop(set.world.members, { focus: now, moment, yaw: MathUtils.degToRad(framing.yaw) });
    clearOverlay(screen.overlay, fit, time);
    const placement = brief({ focus: now, board: fit, moment });
    place(placement);
    return { glow: glowOf(now, moment), overlaid: placement.status !== "hidden" };
  };
};
