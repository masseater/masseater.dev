import { Array as Arr, Option } from "effect";
import { MathUtils } from "three";

import { TICK } from "#/dust/index.ts";
import { hash } from "#/hash.ts";

/** @hime5 tactics-base.errand.duty */
export type Duty = "hop" | "sortie" | "stay";

/** @hime5 tactics-base.errand.assignment */
export type Assignment = Readonly<{ duty: Duty; salt: number }>;

/** @hime5 tactics-base.errand.errand */
export type Errand =
  | Readonly<{ kind: "gone" }>
  | Readonly<{ kind: "home" }>
  | Readonly<{ kind: "hop"; progress: number; outbound: boolean }>
  | Readonly<{ kind: "sortie"; age: number; returning: boolean; heading: number }>
  | Readonly<{ kind: "spare" }>;

/** @hime5 tactics-base.errand.site */
export type Site = "pad" | "spare";

/** @hime5 tactics-base.errand.wisp */
export type Wisp = Readonly<{ kind: "plume" | "puff"; at: Site }>;

/** @hime5 tactics-base.errand.beat */
export type Beat = Readonly<{ errand: Errand; wisps: readonly Wisp[] }>;

/** @hime5 tactics-base.errand.range */
type Range = Readonly<{ base: number; spread: number }>;

/** @hime5 tactics-base.errand.hop-plan */
type HopPlan = Readonly<{ start: number; away: number; back: number }>;

/** @hime5 tactics-base.errand.sortie-plan */
type SortiePlan = Readonly<{ start: number; away: number; period: number }>;

/** @hime5 tactics-base.errand.hop */
const HOP = {
  span: 1.1,
  land: 0.85,
  start: { base: 2, spread: 7 },
  stay: { base: 4, spread: 7 },
} as const;

/** @hime5 tactics-base.errand.sortie */
const SORTIE = {
  lift: 4,
  start: { base: 6, spread: 8 },
  away: { base: 6, spread: 9 },
  rest: { base: 10, spread: 14 },
  heading: { base: 150, spread: 55 },
  plume: { from: 0.3, until: 1 },
} as const;

/** @hime5 tactics-base.errand.slots */
const SLOTS = { start: 11, away: 12, back: 13, heading: 14 } as const;

/** @hime5 tactics-base.errand.at-home */
const AT_HOME: Beat = { errand: { kind: "home" }, wisps: [] };

/** @hime5 tactics-base.errand.at-spare */
const AT_SPARE: Beat = { errand: { kind: "spare" }, wisps: [] };

/** @hime5 tactics-base.errand.gone */
const GONE: Beat = { errand: { kind: "gone" }, wisps: [] };

/** @hime5 tactics-base.errand.landed */
const LANDED: Beat = { errand: { kind: "home" }, wisps: [{ kind: "puff", at: "pad" }] };

/** @hime5 tactics-base.errand.twice */
const TWICE = 2;

/** @hime5 tactics-base.errand.none */
const NONE = 0;

const rangeOf = (salt: number, slot: number, { base, spread }: Range): number =>
  base + hash(salt, slot) * spread;

const siteOf = (outbound: boolean): Site => {
  if (outbound) {
    return "spare";
  }
  return "pad";
};

const isLanding = (spent: number): boolean => {
  const since = spent - HOP.land * HOP.span;
  return since >= NONE && since < TICK;
};

const hopping = (spent: number, outbound: boolean): Beat => ({
  errand: { kind: "hop", progress: spent / HOP.span, outbound },
  wisps: Option.liftPredicate(spent, isLanding).pipe(
    Option.map((): Wisp => ({
      kind: "puff",
      at: siteOf(outbound),
    })),
    Arr.fromOption,
  ),
});

const hopPlanOf = (salt: number): HopPlan => ({
  start: rangeOf(salt, SLOTS.start, HOP.start),
  away: rangeOf(salt, SLOTS.away, HOP.stay),
  back: rangeOf(salt, SLOTS.back, HOP.stay),
});

const hopAt = ({ away }: HopPlan, spent: number): Beat => {
  if (spent < HOP.span) {
    return hopping(spent, true);
  }
  if (spent < HOP.span + away) {
    return AT_SPARE;
  }
  if (spent < HOP.span * TWICE + away) {
    return hopping(spent - HOP.span - away, false);
  }
  return AT_HOME;
};

const hopBeat = (salt: number, time: number): Beat => {
  const plan = hopPlanOf(salt);
  if (time < plan.start) {
    return AT_HOME;
  }
  return hopAt(plan, (time - plan.start) % (HOP.span * TWICE + plan.away + plan.back));
};

const plumeAt = (age: number): readonly Wisp[] =>
  Option.liftPredicate(
    age,
    (spent) => spent >= SORTIE.plume.from && spent < SORTIE.plume.until,
  ).pipe(
    Option.map((): Wisp => ({ kind: "plume", at: "pad" })),
    Arr.fromOption,
  );

const flying = (age: number, returning: boolean, heading: number): Beat => ({
  errand: { kind: "sortie", age, returning, heading },
  wisps: plumeAt(age),
});

const sortiePlanOf = (salt: number): SortiePlan => {
  const away = rangeOf(salt, SLOTS.away, SORTIE.away);
  return {
    start: rangeOf(salt, SLOTS.start, SORTIE.start),
    away,
    period: SORTIE.lift * TWICE + away + rangeOf(salt, SLOTS.back, SORTIE.rest),
  };
};

const sortieAt = ({ away }: SortiePlan, heading: number, spent: number): Beat => {
  const home = SORTIE.lift + away;
  if (spent < SORTIE.lift) {
    return flying(spent, false, heading);
  }
  if (spent < home) {
    return GONE;
  }
  if (spent < home + SORTIE.lift) {
    return flying(SORTIE.lift - (spent - home), true, heading);
  }
  if (spent - home - SORTIE.lift < TICK) {
    return LANDED;
  }
  return AT_HOME;
};

const sortieBeat = (salt: number, time: number): Beat => {
  const plan = sortiePlanOf(salt);
  if (time < plan.start) {
    return AT_HOME;
  }
  const cycle = Math.floor((time - plan.start) / plan.period);
  const heading = MathUtils.degToRad(rangeOf(salt + cycle, SLOTS.heading, SORTIE.heading));
  return sortieAt(plan, heading, time - plan.start - cycle * plan.period);
};

export const beatAt = ({ duty, salt }: Assignment, time: number): Beat => {
  if (duty === "hop") {
    return hopBeat(salt, time);
  }
  if (duty === "sortie") {
    return sortieBeat(salt, time);
  }
  return AT_HOME;
};
