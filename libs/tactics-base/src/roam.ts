import { Boolean as Bool, Option } from "effect";
import { Vector3 } from "three";

import { beatAt } from "#/roam-base/index.ts";
import type { Errand } from "#/roam-base/index.ts";
import { REST, strike } from "#/unit/index.ts";
import type { Pose } from "#/unit/index.ts";

import type { Member } from "./cast.ts";
import { flameOf } from "./flame.ts";

type Hop = Extract<Errand, { kind: "hop" }>;
type Sortie = Extract<Errand, { kind: "sortie" }>;
/** @hime5 tactics-base.roam.leg */
type Leg = Readonly<{ from: Vector3; to: Vector3; progress: number }>;
/** @hime5 tactics-base.roam.flight */
type Flight = Readonly<{ surge: number; burning: boolean }>;
/** @hime5 tactics-base.roam.arms */
type Arms = Readonly<{ swing: number; spread: number }>;

/** @hime5 tactics-base.roam.hop */
const HOP = {
  crouch: 0.2,
  land: 0.85,
  rise: 0.9,
  climb: 0.6,
  arc: 4,
  arms: { swing: 0, spread: 0.25 },
} as const;

/** @hime5 tactics-base.roam.sortie */
const SORTIE = {
  charge: 0.3,
  surge: 0.9,
  climb: 2.2,
  push: 1.6,
  reach: 9,
  tilt: 1.1,
  lean: 0.9,
  arms: { swing: 0.5, spread: 0.3 },
} as const;

/** @hime5 tactics-base.roam.crouch */
const CROUCH = -1.5;

/** @hime5 tactics-base.roam.flat */
const FLAT = 0;

/** @hime5 tactics-base.roam.whole */
const WHOLE = 1;

/** @hime5 tactics-base.roam.square */
const SQUARE = 2;

/** @hime5 tactics-base.roam.outward */
const OUTWARD = 1;

/** @hime5 tactics-base.roam.inward */
const INWARD = -1;

/** @hime5 tactics-base.roam.order */
const ORDER = "YXZ";

const hopFlight = (leg: Leg): Vector3 => {
  const along = (leg.progress - HOP.crouch) / (HOP.land - HOP.crouch);
  const lift = HOP.rise + Math.max(FLAT, leg.to.y - leg.from.y) * HOP.climb;
  return leg.from
    .clone()
    .lerp(leg.to, along)
    .add(new Vector3(FLAT, HOP.arc * lift * along * (WHOLE - along), FLAT));
};

const isAirborne = ({ progress }: Leg): boolean => progress >= HOP.crouch && progress < HOP.land;

const hopSpot = (leg: Leg): Vector3 => {
  if (leg.progress < HOP.crouch) {
    return leg.from;
  }
  if (isAirborne(leg)) {
    return hopFlight(leg);
  }
  return leg.to;
};

const poseOf = (burning: boolean, time: number, { swing, spread }: Arms): Pose => ({
  ...REST,
  armLeft: { swing, spread },
  armRight: { swing, spread: -spread },
  ...Bool.match(burning, {
    onFalse: () => ({ drop: CROUCH, flame: REST.flame }),
    onTrue: () => ({ drop: FLAT, flame: flameOf(time) }),
  }),
});

const hop = (member: Member, leg: Leg, time: number): void => {
  const { rig } = member;
  rig.root.position.copy(hopSpot(leg));
  rig.root.rotation.y = Math.atan2(leg.to.x - leg.from.x, leg.to.z - leg.from.z);
  strike(rig, poseOf(isAirborne(leg), time, HOP.arms));
};

const hopOf = (member: Member, { progress, outbound }: Hop, time: number): void => {
  const { at } = member.target;
  for (const spare of Option.toArray(member.spare)) {
    hop(
      member,
      Bool.match(outbound, {
        onFalse: () => ({ from: spare, to: at, progress }),
        onTrue: () => ({ from: at, to: spare, progress }),
      }),
      time,
    );
  }
};

const climbOf = ({ age }: Sortie, { surge, burning }: Flight): number =>
  Bool.match(burning, {
    onFalse: () => FLAT,
    onTrue: () => SORTIE.climb * (age - SORTIE.charge) + SORTIE.push * surge ** SQUARE,
  });

const yawOf = ({ face }: Member, { heading, returning }: Sortie, { surge }: Flight): number => {
  const sign = Bool.match(returning, { onFalse: () => OUTWARD, onTrue: () => INWARD });
  return Bool.match(surge > FLAT, {
    onFalse: () => face,
    onTrue: () => Math.atan2(Math.sin(heading) * sign, Math.cos(heading) * sign),
  });
};

const sortieAt = (member: Member, errand: Sortie, flight: Flight): void => {
  const { rig, target } = member;
  const forward = SORTIE.reach * flight.surge ** SQUARE;
  rig.root.rotation.order = ORDER;
  rig.root.position.set(
    target.at.x + Math.sin(errand.heading) * forward,
    target.at.y + climbOf(errand, flight),
    target.at.z + Math.cos(errand.heading) * forward,
  );
  rig.root.rotation.set(
    Math.min(SORTIE.tilt, flight.surge * SORTIE.lean),
    yawOf(member, errand, flight),
    FLAT,
  );
};

const sortie = (member: Member, errand: Sortie, time: number): void => {
  const flight = {
    surge: Math.max(FLAT, errand.age - SORTIE.surge),
    burning: errand.age >= SORTIE.charge,
  };
  sortieAt(member, errand, flight);
  strike(member.rig, poseOf(flight.burning, time, SORTIE.arms));
};

const stay = (member: Member, errand: Errand): void => {
  if (errand.kind === "gone") {
    member.rig.root.visible = false;
  }
  if (errand.kind === "spare") {
    for (const spare of Option.toArray(member.spare)) {
      member.rig.root.position.copy(spare);
    }
  }
};

const fly = (member: Member, errand: Errand, time: number): void => {
  if (errand.kind === "hop") {
    hopOf(member, errand, time);
  }
  if (errand.kind === "sortie") {
    sortie(member, errand, time);
  }
};

export const roam = (member: Member, time: number): void => {
  const { errand } = beatAt(member.errand, time);
  stay(member, errand);
  fly(member, errand, time);
};
