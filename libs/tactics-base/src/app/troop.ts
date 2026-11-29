import { reachOf, REST, strike } from "#/entities/unit/index.ts";
import type { Pose } from "#/entities/unit/index.ts";

import type { Member } from "./cast.ts";
import type { Focus, Moment } from "./focus.ts";

export type Parade = Readonly<{ focus: Focus; moment: Moment; yaw: number }>;

const SALUTE = { from: 0.3, high: -2.7, out: -0.15, left: 0.2, look: 0.35 } as const;
const HOP = { until: 0.5, lift: 1 } as const;
const TURN = { lead: 0.35, notches: 6 } as const;
const NOTCH = Math.PI / TURN.notches;
const FLAT = 0;

const liftOf = (age: number): number => {
  if (age >= SALUTE.from && age < HOP.until) {
    return HOP.lift;
  }
  return FLAT;
};

const saluteOf = ({ rig }: Member, age: number): Pose => {
  if (age < SALUTE.from) {
    return { ...REST, look: SALUTE.look };
  }
  return {
    ...REST,
    look: SALUTE.look,
    armRight: { swing: reachOf(rig.kind, SALUTE.high), spread: SALUTE.out },
    armLeft: { swing: FLAT, spread: SALUTE.left },
    drop: liftOf(age),
  };
};

const isChosen = (member: Member, focus: Focus): boolean =>
  focus.status === "selected" && focus.target.id === member.target.id;

const present = (member: Member, { moment, yaw }: Parade): void => {
  member.rig.root.rotation.y = Math.round((yaw - TURN.lead) / NOTCH) * NOTCH;
  strike(member.rig, saluteOf(member, moment.age));
};

export const poseTroop = (members: readonly Member[], parade: Parade): void => {
  for (const member of members) {
    if (isChosen(member, parade.focus)) {
      present(member, parade);
    } else {
      member.rig.root.rotation.y = member.face;
      strike(member.rig, REST);
    }
  }
};
