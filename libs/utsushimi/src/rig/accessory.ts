import { Array as Arr, Option, pipe } from "effect";

import { Vec } from "#/vec.ts";

import type { Rig } from "./clump.ts";
import { Frame } from "./frame.ts";
import type { Frames } from "./frame.ts";
import { Geometry } from "./geometry.ts";
import { HairPose } from "./hair.ts";
import type { Deform } from "./hair.ts";
import type { Phys } from "./phys.ts";
import type { Physics } from "./physics.ts";
import type { Pins } from "./pins.ts";
import { PhysShift } from "./shift.ts";

/** @hime5 utsushimi.accessory.piece */
export interface Piece {
  readonly cell: number;
  readonly deform: Deform;
}

const attachOf = (rig: Rig, phys: Phys): Deform => {
  const { head, surfaces } = rig;
  if (phys.spec.attach === "body") {
    return (at) => {
      Geometry.bodyT(head, at);
    };
  }
  if (phys.spec.attach === "skin") {
    return (at) => {
      Geometry.surfMap(head, surfaces.skin, at);
      Geometry.headPose(head, at);
    };
  }
  const origin = new Vec();
  return (at) => {
    origin.copy(at);
    Geometry.surfMap(head, surfaces.shell.hat, at);
    HairPose.hairPose(head, at, origin);
  };
};

export class Accessories {
  readonly #rig: Rig;
  readonly #physics: Physics;
  readonly #pins: Pins;
  readonly #frames: Frames;
  readonly #made = new Map<Phys, Frame>();
  readonly #anchor = new Vec();

  public constructor(
    rig: Rig,
    parts: { readonly physics: Physics; readonly pins: Pins; readonly frames: Frames },
  ) {
    this.#rig = rig;
    this.#physics = parts.physics;
    this.#pins = parts.pins;
    this.#frames = parts.frames;
  }

  public readonly piece = (phys: Phys): Piece => {
    const chain = this.#physics.chainOf(phys);
    const frame = this.#frameOf(chain);
    return { cell: phys.cell, deform: this.#deformOf(phys, { chain, frame }) };
  };

  readonly #deformOf = (
    phys: Phys,
    parts: { readonly chain: readonly Phys[]; readonly frame: Option.Option<Frame> },
  ): Deform => {
    const { chain, frame } = parts;
    if (Option.isSome(frame) && phys.spec.hang === true) {
      return this.#hang(chain, { phys, frame: frame.value });
    }
    const attach = pipe(
      frame,
      Option.match({
        onNone: () => attachOf(this.#rig, phys),
        onSome: (found): Deform => found.apply,
      }),
    );
    return (at) => {
      this.#shiftAll(chain, at);
      attach(at);
    };
  };

  readonly #hang = (
    chain: readonly Phys[],
    parts: { readonly phys: Phys; readonly frame: Frame },
  ): Deform => {
    const { phys, frame } = parts;
    const [, ...parents] = chain;
    const anchor = this.#anchor;
    const { pose } = this.#rig.head;
    return (at) => {
      PhysShift.shift(phys, at, this.#physics.pulse);
      const lx = at.x - phys.px;
      const ly = at.y - phys.py;
      anchor.set(phys.px, phys.py);
      this.#shiftAll(parents, anchor);
      frame.apply(anchor);
      const angle = Math.atan2(pose.sinR, pose.cosR);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      at.set(anchor.x + (lx * cos - ly * sin), anchor.y + (lx * sin + ly * cos));
    };
  };

  readonly #shiftAll = (chain: readonly Phys[], at: Vec): void => {
    for (const link of chain) {
      PhysShift.shift(link, at, this.#physics.pulse);
    }
  };

  readonly #frameOf = (chain: readonly Phys[]): Option.Option<Frame> =>
    pipe(
      chain,
      Arr.findLast((link) => Option.isSome(link.frame)),
      Option.flatMap((found) =>
        pipe(
          Option.fromNullishOr(this.#made.get(found)),
          Option.orElse(() => this.#makeFrame(found)),
        ),
      ),
    );

  readonly #makeFrame = (root: Phys): Option.Option<Frame> =>
    pipe(
      root.frame,
      Option.map((spec) => {
        const frame = Option.fromNullishOr(spec.pin).pipe(
          Option.flatMap(this.#pins.of),
          Option.getOrElse(
            () =>
              new Frame(this.#rig, {
                spec,
                frames: this.#frames,
                anchor: [root.px, root.py],
                stand: root.type === "sprout",
              }),
          ),
        );
        this.#made.set(root, frame);
        return frame;
      }),
    );
}
