import { Option, Record as Rec, pipe } from "effect";

import { TWO } from "#/shared/lib/consts.ts";

import type { Rig } from "./clump.ts";
import { Frame } from "./frame.ts";
import type { Frames } from "./frame.ts";
import type { AvatarSpec, FrameSpec, Layer } from "./spec.ts";

export class Pins {
  readonly #rig: Rig;
  readonly #spec: AvatarSpec;
  readonly #byName: ReadonlyMap<string, Layer>;
  readonly #frames: Frames;
  readonly #made = new Map<string, Frame>();

  public constructor(
    rig: Rig,
    parts: {
      readonly spec: AvatarSpec;
      readonly byName: ReadonlyMap<string, Layer>;
      readonly frames: Frames;
    },
  ) {
    this.#rig = rig;
    this.#spec = parts.spec;
    this.#byName = parts.byName;
    this.#frames = parts.frames;
  }

  public readonly of = (name: string): Option.Option<Frame> =>
    pipe(
      Option.fromNullishOr(this.#made.get(name)),
      Option.orElse(() => this.#make(name)),
    );

  readonly #specOf = (name: string): Option.Option<FrameSpec> =>
    pipe(Option.fromNullishOr(this.#spec.rigidPins), Option.flatMap(Rec.get(name)));

  readonly #layerOf = (name: string): Option.Option<Layer> =>
    Option.fromNullishOr(this.#byName.get(name));

  readonly #make = (name: string): Option.Option<Frame> =>
    pipe(
      Option.all([this.#specOf(name), this.#layerOf(name)]),
      Option.map(([spec, layer]) => {
        const frame = new Frame(this.#rig, {
          spec,
          frames: this.#frames,
          anchor: [layer.left + layer.width / TWO, layer.top + layer.height / TWO],
          stand: false,
        });
        this.#made.set(name, frame);
        return frame;
      }),
    );
}
