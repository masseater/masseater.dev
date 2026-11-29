import type { Look, Screen } from "#/entities/screen/index.ts";
import type { Framing } from "#/entities/view/index.ts";

import type { Controls } from "./controls.ts";
import { createCutaway } from "./cutaway.ts";
import type { Fit } from "./fit.ts";
import { glowOf, momentOf } from "./focus.ts";
import { lookFor } from "./look.ts";
import { createOverlay } from "./overlay.ts";
import type { Set } from "./set.ts";
import { poseTroop } from "./troop.ts";

export type Cue = Readonly<{ look: Look; overlaid: boolean }>;

export type Take = Readonly<{ fit: Fit; framing: Framing; time: number }>;

export type Director = (take: Take) => Cue;

export type Company = Pick<Controls, "place" | "watch"> &
  Readonly<{ screen: Screen; set: Set; still: boolean }>;

export const createDirector = ({ screen, set, still, watch, place }: Company): Director => {
  const cutaway = createCutaway(set);
  const overlay = createOverlay({ screen, set, place });
  return ({ fit, framing, time }) => {
    const focus = watch(time);
    const moment = momentOf(focus, time, still);
    const shot = cutaway({ focus, age: moment.age, aspect: fit.aspect, framing });
    poseTroop(set.world.members, { focus, moment, yaw: framing.yaw, shot });
    return {
      overlaid: overlay({ focus, board: fit, moment }),
      look: lookFor({ framing, mood: set.mood, glow: glowOf(focus, moment) }, shot),
    };
  };
};
