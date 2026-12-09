import { Boolean as Bool, Option, pipe } from "effect";
import { MathUtils } from "three";

import type { Shot } from "#/leave-base/index.ts";
import { reachOf, REST, strike } from "#/unit/index.ts";
import type { Pose } from "#/unit/index.ts";

import type { Member } from "./cast.ts";
import { flameOf } from "./flame.ts";
import { heldBy } from "./focus.ts";
import type { Focus, Moment } from "./focus.ts";
import { descentAt } from "./opening.ts";
import { raise } from "./puffs.ts";
import type { Troop } from "./puffs.ts";
import { roam } from "./roam.ts";

/** @hime5 tactics-base.troop.parade */
export type Parade = Readonly<{
  focus: Focus;
  moment: Moment;
  yaw: number;
  shot: Option.Option<Shot>;
}>;

/** @hime5 tactics-base.troop.salute */
const SALUTE = { from: 0.3, high: -2.7, out: -0.15, left: 0.2, look: 0.35 } as const;

/** @hime5 tactics-base.troop.hop */
const HOP = { until: 0.5, lift: 1 } as const;

/** @hime5 tactics-base.troop.turn */
const TURN = { lead: 0.35, notches: 6 } as const;

/** @hime5 tactics-base.troop.launch */
const LAUNCH = {
  swing: 0.5,
  spread: 0.3,
  crouch: 0.3,
  drop: -1.5,
  thrust: 16,
  kick: 1.5,
  gone: 60,
} as const;

/** @hime5 tactics-base.troop.idle */
const IDLE = {
  rate: 0.8,
  low: 0.55,
  drop: -1,
  spread: 0.06,
  glance: 0.13,
  phases: 3,
  away: 0.86,
  aside: 0.6,
  side: 0.5,
  reach: 1.2,
} as const;

/** @hime5 tactics-base.troop.notch */
const NOTCH = Math.PI / TURN.notches;

/** @hime5 tactics-base.troop.whole */
const WHOLE = 1;

/** @hime5 tactics-base.troop.flat */
const FLAT = 0;

/** @hime5 tactics-base.troop.square */
const SQUARE = 2;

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

const present = (member: Member, { moment, yaw }: Parade): void => {
  const facing = MathUtils.degToRad(yaw) - TURN.lead;
  member.rig.root.rotation.y = Math.round(facing / NOTCH) * NOTCH;
  strike(member.rig, saluteOf(member, moment.age));
};

const crouchOf = (age: number): number => {
  if (age < LAUNCH.crouch) {
    return LAUNCH.drop;
  }
  return FLAT;
};

const riseOf = (age: number): number => {
  const since = Math.max(FLAT, age - LAUNCH.crouch);
  return LAUNCH.thrust * since ** SQUARE + LAUNCH.kick * since;
};

const launch = ({ rig, target }: Member, { age, time }: Moment, { cut }: Shot): void => {
  const { at } = target;
  rig.root.rotation.y = Math.atan2(cut.position.x - at.x, cut.position.z - at.z) - TURN.lead;
  rig.root.position.y = at.y + riseOf(age);
  strike(rig, {
    ...REST,
    look: SALUTE.look,
    armLeft: { swing: LAUNCH.swing, spread: LAUNCH.spread },
    armRight: { swing: LAUNCH.swing, spread: -LAUNCH.spread },
    drop: crouchOf(age),
    flame: flameOf(time),
  });
};

const land = ({ rig, target }: Member, { age, time }: Moment): void => {
  rig.root.position.y = target.at.y + descentAt(age);
  strike(rig, {
    ...REST,
    armLeft: { swing: FLAT, spread: LAUNCH.spread },
    armRight: { swing: FLAT, spread: -LAUNCH.spread },
    flame: flameOf(time),
  });
};

const glanceOf = ({ phase }: Member, { time, still }: Moment): number => {
  if (still || (time * IDLE.glance + phase * IDLE.phases) % WHOLE <= IDLE.away) {
    return FLAT;
  }
  if (phase > IDLE.side) {
    return IDLE.aside;
  }
  return -IDLE.aside;
};

const gazeOf = (member: Member, { focus, yaw, moment }: Parade): number => {
  if (focus.status === "hovering" && focus.target.id === member.target.id) {
    const turn = MathUtils.degToRad(yaw) - member.face;
    return MathUtils.clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -IDLE.reach, IDLE.reach);
  }
  return glanceOf(member, moment);
};

const idleOf = (member: Member, parade: Parade): Pose => {
  const { time, still } = parade.moment;
  if (still || (time * IDLE.rate + member.phase) % WHOLE <= IDLE.low) {
    return { ...REST, look: gazeOf(member, parade) };
  }
  return {
    ...REST,
    look: gazeOf(member, parade),
    drop: IDLE.drop,
    armLeft: { swing: FLAT, spread: IDLE.spread },
    armRight: { swing: FLAT, spread: -IDLE.spread },
  };
};

const act = (member: Member, parade: Parade): void => {
  if (parade.focus.status === "selected") {
    present(member, parade);
    return;
  }
  member.rig.root.position.y = member.target.at.y + LAUNCH.gone;
  for (const shot of Option.toArray(parade.shot)) {
    launch(member, parade.moment, shot);
  }
};

const isChosen = (member: Member, focus: Focus): boolean =>
  pipe(
    heldBy(focus),
    Option.exists((target) => target.id === member.target.id),
  );

const isRoaming = ({ shot }: Parade): boolean => Option.isNone(shot);

const settle = ({ rig, target, face }: Member, parade: Parade): void => {
  if (isRoaming(parade)) {
    rig.root.visible = true;
    rig.root.position.copy(target.at);
    rig.root.rotation.set(FLAT, face, FLAT);
    return;
  }
  rig.root.position.y = target.at.y;
  rig.root.rotation.y = face;
};

const poseMember = (member: Member, parade: Parade): void => {
  settle(member, parade);
  strike(member.rig, idleOf(member, parade));
  if (isChosen(member, parade.focus)) {
    act(member, parade);
  } else if (isRoaming(parade)) {
    roam(member, parade.moment.time);
  }
  if (parade.focus.status === "opening" && member.rig.kind === "lead") {
    land(member, parade.moment);
  }
};

export const poseTroop = (troop: Troop, parade: Parade): void => {
  for (const member of troop.members) {
    poseMember(member, parade);
  }
  const roamers = Bool.match(isRoaming(parade), {
    onFalse: () => [],
    onTrue: () => troop.members,
  });
  raise({ ...troop, members: roamers }, parade.focus, parade.moment.time);
};
