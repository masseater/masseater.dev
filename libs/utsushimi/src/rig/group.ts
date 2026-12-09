import { Option } from "effect";

import { ONE, TWO, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import { Vec } from "#/vec.ts";

import { Geometry } from "./geometry.ts";
import type { Head } from "./head.ts";
import type { Surface } from "./surfaces.ts";

/** @hime5 utsushimi.group.group-options */
export interface GroupOptions {
  readonly anchorX: number;
  readonly anchorY: number;
  readonly depth: number;
  readonly surface: Option.Option<Surface>;
  readonly narrow: number;
  readonly pitchDepth: number;
  readonly lead: number;
  readonly leadFit: Option.Option<number>;
  readonly asym: number;
  readonly asymWidth: number;
  readonly fit: Option.Option<readonly [number, number]>;
  readonly round: number;
  readonly mouthPitch: number;
  readonly eyeShift: number;
  readonly axis: Option.Option<number>;
  readonly axisRight: Option.Option<number>;
}

/** @hime5 utsushimi.group.group-defaults */
export const GROUP_DEFAULTS = {
  depth: ZERO,
  surface: Option.none<Surface>(),
  narrow: ZERO,
  pitchDepth: ZERO,
  lead: ZERO,
  leadFit: Option.none<number>(),
  asym: ZERO,
  asymWidth: ONE,
  fit: Option.none<readonly [number, number]>(),
  round: ZERO,
  mouthPitch: ZERO,
  eyeShift: ZERO,
  axis: Option.none<number>(),
  axisRight: Option.none<number>(),
};

/** @hime5 utsushimi.group.limit */
const LIMIT = {
  side: 20,
  minScale: 0.35,
  minMouth: 0.5,
  shear: 0.25,
  asym: 0.7,
  reach: 0.3,
  tiny: 1e-9,
};

const sideOf = (head: Head, anchorX: number): number => {
  if (anchorX < head.centerX - LIMIT.side) {
    return -ONE;
  }
  if (anchorX > head.centerX + LIMIT.side) {
    return ONE;
  }
  return ZERO;
};

const pick = <Value>(head: Head, choice: { readonly up: Value; readonly down: Value }): Value => {
  if (head.pose.sinP > ZERO) {
    return choice.up;
  }
  return choice.down;
};

const leadOf = (head: Head, options: GroupOptions): number =>
  Option.match(options.leadFit, {
    onNone: () => options.lead,
    onSome: (fit) => Num.lerp(options.lead, fit, Num.clamp(head.tune.mouthFit, ZERO, ONE)),
  });

const placeByDepth = (head: Head, options: GroupOptions, at: Vec): void => {
  const { tune, pose } = head;
  const depth = options.depth * tune.depth;
  Geometry.rotMap(head, at.set(options.anchorX, options.anchorY), depth);
  const lead = depth * leadOf(head, options) * tune.solid * pose.sinY;
  const shift = options.eyeShift * tune.eyeFit * tune.depth * pose.sinY;
  at.set(
    at.x +
      lead * Number(options.lead !== ZERO) +
      shift * Number(options.eyeShift !== ZERO && tune.eyeFit > ZERO),
    at.y,
  );
};

const fitY = (head: Head, options: GroupOptions, y: number): number =>
  Option.match(options.fit, {
    onNone: () => y,
    onSome: ([up, down]) => {
      if (head.tune.faceFit <= ZERO) {
        return y;
      }
      const depth =
        pick(head, { up, down }) *
        head.tune.depth *
        head.pose.cosY *
        pick(head, { up: ONE, down: Geometry.PITCH.down });
      return Num.lerp(
        y,
        Geometry.pitchY(head, options.anchorY, depth),
        Math.min(head.tune.faceFit, ONE),
      );
    },
  });

const pitchedY = (head: Head, options: GroupOptions, y: number): number => {
  if (options.pitchDepth === ZERO) {
    return y;
  }
  const scale = pick(head, { up: ONE, down: Geometry.PITCH.down });
  return Geometry.pitchY(
    head,
    options.anchorY,
    options.pitchDepth * head.tune.depth * head.pose.cosY * scale,
  );
};

const axisOf = (head: Head, options: GroupOptions): number => {
  const left = Option.getOrElse(options.axis, () => options.anchorX);
  if (Option.isSome(options.axisRight) && head.pose.sinY > ZERO) {
    return options.axisRight.value;
  }
  return left;
};

export class Group {
  readonly #head: Head;
  readonly #options: GroupOptions;
  readonly #side: number;
  readonly #anchor = new Vec();
  #scaleX = ONE;
  #scaleY = ONE;
  #shear = ZERO;
  #asym = ZERO;
  #round = ZERO;
  #roundWeight = ZERO;
  #roundReach = ZERO;
  #bend = ZERO;
  #axis: number;

  public constructor(head: Head, options: GroupOptions) {
    this.#head = head;
    this.#options = options;
    this.#side = sideOf(head, options.anchorX);
    this.#axis = Option.getOrElse(options.axis, () => options.anchorX);
  }

  public get anchorX(): number {
    return this.#options.anchorX;
  }

  public get anchorY(): number {
    return this.#options.anchorY;
  }

  public get scaleX(): number {
    return this.#scaleX;
  }

  public readonly update = (): void => {
    this.#place();
    this.#scale();
    this.#skew();
  };

  public readonly apply = (at: Vec): void => {
    const head = this.#head;
    const lx = at.x - this.#options.anchorX;
    const ly = at.y - this.#options.anchorY;
    const bend = this.#bendAt(lx);
    at.set(
      this.#anchor.x + this.#scaleX * lx - this.#offsetAt(at.x) + head.pose.tilt * ly,
      this.#anchor.y + this.#shear * lx + this.#scaleY * ly + bend,
    );
    Geometry.headPose(head, at);
  };

  readonly #place = (): void => {
    const head = this.#head;
    const options = this.#options;
    const at = this.#anchor;
    if (Option.isSome(options.surface)) {
      Geometry.surfMap(head, options.surface.value, at.set(options.anchorX, options.anchorY));
    } else {
      placeByDepth(head, options, at);
    }
    at.set(at.x, fitY(head, options, pitchedY(head, options, at.y)));
  };

  readonly #scale = (): void => {
    const { pose, tune } = this.#head;
    const options = this.#options;
    this.#scaleX = Math.max(LIMIT.minScale, pose.cosY - options.narrow * this.#side * pose.sinY);
    this.#scaleY = pose.cosP;
    if (options.mouthPitch !== ZERO) {
      const size = Math.max(LIMIT.minMouth, ONE - tune.mouthDownSize * Math.max(ZERO, -pose.sinP));
      this.#scaleX *= size;
      this.#scaleY *= size;
      this.#bend = tune.mouthPitchBend * pose.sinP * options.mouthPitch;
    }
  };

  readonly #skew = (): void => {
    const { pose, tune } = this.#head;
    const options = this.#options;
    this.#shear = LIMIT.shear * pose.sinY * pose.sinP;
    const limit = LIMIT.asym * this.#scaleX;
    this.#asym =
      Num.clamp(options.asym * tune.solid * pose.sinY, -limit, limit) *
      Number(options.asym !== ZERO);
    this.#axis = axisOf(this.#head, options);
    this.#rounding();
  };

  readonly #rounding = (): void => {
    const { pose, tune } = this.#head;
    const options = this.#options;
    this.#roundWeight = ZERO;
    this.#round = ZERO;
    if (options.round !== ZERO) {
      this.#roundWeight = Num.clamp(tune.mouthFit, ZERO, ONE);
    }
    if (this.#roundWeight > ZERO) {
      this.#round = (tune.solid * pose.sinY) / (TWO * options.round);
    }
    this.#roundReach = (LIMIT.reach * this.#scaleX) / Math.max(Math.abs(this.#round), LIMIT.tiny);
  };

  readonly #offsetAt = (x: number): number => {
    let offset = ZERO;
    if (this.#asym !== ZERO) {
      const reach = x - this.#axis;
      offset = (this.#asym * reach * reach) / Math.hypot(reach, this.#options.asymWidth);
    }
    if (this.#roundWeight > ZERO) {
      const reach = Math.abs(x - this.#axis);
      const held = Math.min(reach, this.#roundReach);
      offset = Num.lerp(offset, this.#round * held * (TWO * reach - held), this.#roundWeight);
    }
    return offset;
  };

  readonly #bendAt = (lx: number): number => {
    if (this.#bend === ZERO) {
      return ZERO;
    }
    const along = lx / this.#options.mouthPitch;
    return this.#bend * along * along;
  };
}
