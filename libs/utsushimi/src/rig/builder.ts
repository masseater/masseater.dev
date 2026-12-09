import type { Accessories } from "./accessory.ts";
import type { Deform } from "./hair.ts";
import type { Scene } from "./part.ts";
import type { Physics } from "./physics.ts";
import type { Pins } from "./pins.ts";

/** @hime5 utsushimi.builder.builder */
export interface Builder {
  readonly scene: Scene;
  readonly physics: Physics;
  readonly accessories: Accessories;
  readonly pins: Pins;
  readonly register: (name: string, deform: Deform) => void;
}
