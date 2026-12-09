import type { Vector3 } from "three";

/** @hime5 tactics-base.spec.kind */
export type Kind = "billow" | "plume" | "puff";

/** @hime5 tactics-base.spec.shape */
export type Shape = "ring" | "scatter";

/** @hime5 tactics-base.spec.spec */
export type Spec = Readonly<{
  shape: Shape;
  count: number;
  life: number;
  from: number;
  to: number;
  colour: string;
}>;

/** @hime5 tactics-base.spec.source */
export type Source = Readonly<{ kind: Kind; spot: Vector3 }>;

/** @hime5 tactics-base.spec.burst */
export type Burst = Source & Readonly<{ age: number; salt: number }>;

/** @hime5 tactics-base.spec.tick */
export const TICK = 0.1;

/** @hime5 tactics-base.spec.specs */
export const SPECS: Readonly<Record<Kind, Spec>> = {
  puff: { shape: "ring", count: 6, life: 0.5, from: 0.16, to: 0.05, colour: "#cdbf9f" },
  plume: { shape: "scatter", count: 2, life: 0.7, from: 0.14, to: 0.04, colour: "#d8d2c4" },
  billow: { shape: "scatter", count: 2, life: 0.7, from: 0.14, to: 0.4, colour: "#d8d2c4" },
};
