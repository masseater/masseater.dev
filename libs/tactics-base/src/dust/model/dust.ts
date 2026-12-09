import { Array as Arr, pipe } from "effect";
import { Vector3 } from "three";

import { hash } from "#/hash.ts";

import { SPECS } from "./spec.ts";
import type { Burst, Shape } from "./spec.ts";

/** @hime5 tactics-base.dust.spark */
export type Spark = Readonly<{ at: Vector3; size: number; colour: string }>;

/** @hime5 tactics-base.dust.place */
type Place = (burst: Burst, index: number) => Vector3;

/** @hime5 tactics-base.dust.ring */
const RING = { reach: 0.25, lift: 0.06, speed: 0.9, rise: 0.25 } as const;

/** @hime5 tactics-base.dust.scatter */
const SCATTER = { reach: 0.5, lift: 0.1, speed: 1.6, rise: 0.3 } as const;

/** @hime5 tactics-base.dust.salts */
const SALTS = { across: 3, along: 5 } as const;

/** @hime5 tactics-base.dust.turns */
const TURNS = 2;

/** @hime5 tactics-base.dust.whole */
const WHOLE = Math.PI * TURNS;

/** @hime5 tactics-base.dust.half */
const HALF = 0.5;

/** @hime5 tactics-base.dust.none */
const NONE = 0;

const jitter = (first: number, second: number): number => hash(first, second) - HALF;

const ringOf: Place = ({ kind, spot, age, salt }, index) => {
  const angle = (index / SPECS[kind].count) * WHOLE + hash(salt, index);
  const out = new Vector3(Math.cos(angle), NONE, Math.sin(angle));
  const lift = new Vector3(NONE, RING.lift + RING.rise * age, NONE);
  return spot
    .clone()
    .addScaledVector(out, RING.reach + RING.speed * age)
    .add(lift);
};

const scatterOf: Place = ({ spot, age, salt }, index) => {
  const offset = new Vector3(
    jitter(salt, index) * SCATTER.reach,
    SCATTER.lift,
    jitter(index, salt) * SCATTER.reach,
  );
  const drift = new Vector3(
    jitter(salt, index + SALTS.across) * SCATTER.speed,
    SCATTER.rise,
    jitter(index + SALTS.along, salt) * SCATTER.speed,
  );
  return spot.clone().add(offset).addScaledVector(drift, age);
};

/** @hime5 tactics-base.dust.places */
const PLACES: Readonly<Record<Shape, Place>> = { ring: ringOf, scatter: scatterOf };

const sparkOf = (burst: Burst, index: number): Spark => {
  const { shape, from, to, life, colour } = SPECS[burst.kind];
  return {
    at: PLACES[shape](burst, index),
    size: from + ((to - from) * burst.age) / life,
    colour,
  };
};

const burstSparks = (burst: Burst): readonly Spark[] =>
  Arr.makeBy(SPECS[burst.kind].count, (index) => sparkOf(burst, index));

export const sparksOf = (bursts: readonly Burst[]): readonly Spark[] =>
  pipe(bursts, Arr.flatMap(burstSparks));
