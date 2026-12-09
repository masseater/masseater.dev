import { ONE, TWO, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import { Values, Vec } from "#/vec.ts";

import { Geometry } from "./geometry.ts";
import { ClumpShape, HairPose } from "./hair.ts";
import type { Axis, Bend, Clock } from "./hair.ts";
import type { Head } from "./head.ts";
import type { ClumpSpec, Layer } from "./spec.ts";
import type { SpringShape } from "./spring.ts";
import type { Surface, Surfaces } from "./surfaces.ts";
import type { Hair, SwayKind } from "./sway.ts";

/** @hime5 utsushimi.clump.rig */
export interface Rig {
  readonly head: Head;
  readonly surfaces: Surfaces;
  readonly hair: Hair;
  readonly clock: Readonly<Clock>;
  readonly wrap: number;
  readonly hasClumps: boolean;
}

const { CLUMP } = ClumpShape;

/** @hime5 utsushimi.clump.unstamped */
const UNSTAMPED = -1;

/** @hime5 utsushimi.clump.sway-kinds */
const SWAY_KINDS: ReadonlySet<string> = new Set(["side", "back", "tail", "ahoge", "ribbon"]);

const isSwayKind = (group: string): group is SwayKind => SWAY_KINDS.has(group);

const kindOf = (group: string): SwayKind => {
  if (isSwayKind(group)) {
    return group;
  }
  return "bangs";
};

const surfaceOf = (surfaces: Surfaces, back: boolean): Surface => {
  if (back) {
    return surfaces.shell.clumpBack;
  }
  return surfaces.shell.clumpFront;
};

const windOf = (rig: Rig, phase: number, reach: number): number => {
  const { fluff } = rig.head.tune;
  const calm = Number(rig.clock.idle) * CLUMP.idleWind + Number(!rig.clock.idle) * CLUMP.busyWind;
  return (
    fluff *
    calm *
    CLUMP.wind *
    Math.sin(rig.clock.frame * CLUMP.windRate + reach * CLUMP.windSpread + phase)
  );
};

const springOf = (rig: Rig, clump: ClumpSpec): SpringShape => {
  const kind = kindOf(clump.group);
  if (clump.shared === true) {
    return rig.hair.globals[kind].spring;
  }
  return rig.hair.add(kind, true);
};

const wrapDepthOf = (rig: Rig, layer: Layer): number => {
  const r0 = rig.head.faceRadius;
  const center = layer.left + layer.width / TWO - rig.head.centerX;
  return (
    CLUMP.wrapDepth *
    r0 *
    Math.sqrt(Math.max(ZERO, ONE - (center / (CLUMP.wrapRadius * r0)) ** TWO))
  );
};

const startOf = (back: boolean): number => {
  if (back) {
    return CLUMP.backStart;
  }
  return CLUMP.frontStart;
};

const { read } = Values;

const sample = (
  table: Float32Array,
  at: { readonly base: number; readonly offset: number; readonly fraction: number },
): number => {
  const from = read(table, at.base + at.offset);
  return from + (read(table, at.base + CLUMP.stride + at.offset) - from) * at.fraction;
};

const reachOf = (rig: Rig, clump: ClumpSpec): number =>
  Num.clamp(
    (clump.tip[ZERO] - rig.head.centerX) / (CLUMP.reachRadius * rig.head.faceRadius),
    -ONE,
    ONE,
  );

const bendOf = (clump: ClumpSpec, reach: number): Bend => ({
  start: startOf(clump.group === "back"),
  maxAngle: ClumpShape.maxAngleOf(clump.group),
  inward: ClumpShape.inwardOf(clump.group, reach),
});

const wrapOf = (rig: Rig, parts: { readonly layer: Layer; readonly clump: ClumpSpec }): Wrap => ({
  weight: rig.wrap * Number(parts.clump.group === "back" && parts.clump.shared !== true),
  center: parts.layer.left + parts.layer.width / TWO - rig.head.centerX,
  depth: wrapDepthOf(rig, parts.layer),
});

const placeOf = (axis: Axis, at: Vec): { readonly along: number; readonly across: number } => {
  const dx = at.x - axis.rootX;
  const dy = at.y - axis.rootY;
  return {
    along: dx * axis.alongX + dy * axis.alongY,
    across: dx * axis.alongY + dy * -axis.alongX,
  };
};

/** @hime5 utsushimi.clump.wrap */
interface Wrap {
  readonly weight: number;
  readonly center: number;
  readonly depth: number;
}

export class Clump {
  public readonly deform: (at: Vec) => void;
  readonly #rig: Rig;
  readonly #spring: SpringShape;
  readonly #axis: Axis;
  readonly #bend: Bend;
  readonly #surface: Surface;
  readonly #reach: number;
  readonly #phase: number;
  readonly #wrap: Wrap;
  readonly #table = new Float32Array((CLUMP.rows + ONE) * CLUMP.stride);
  readonly #origin = new Vec();
  #stamp = UNSTAMPED;

  public constructor(rig: Rig, parts: { readonly layer: Layer; readonly clump: ClumpSpec }) {
    this.#rig = rig;
    this.#spring = springOf(rig, parts.clump);
    this.#axis = ClumpShape.axisOf(parts.clump);
    this.#reach = reachOf(rig, parts.clump);
    this.#bend = bendOf(parts.clump, this.#reach);
    this.#phase = rig.hair.count * CLUMP.phaseRate;
    this.#surface = surfaceOf(rig.surfaces, parts.clump.group === "back");
    this.#wrap = wrapOf(rig, parts);
    this.deform = (at): void => {
      this.#bendPoint(at);
    };
  }

  readonly #update = (): void => {
    const rig = this.#rig;
    const spring = this.#spring;
    this.#stamp = rig.clock.frame;
    const lag = CLUMP.lag * this.#reach * (ONE + CLUMP.lagFluff * rig.head.tune.fluff);
    const wind = windOf(rig, this.#phase, this.#reach);
    ClumpShape.fillTable(this.#table, {
      axis: this.#axis,
      bend: this.#bend,
      drive: {
        phi: (spring.phi - spring.speed * lag) * ONE + wind,
        tip: (spring.tip - spring.tipSpeed * lag * CLUMP.tipLag) * ONE + wind * CLUMP.tipWind,
        lift: spring.bounce * this.#reach * CLUMP.lift,
      },
    });
  };

  readonly #bendPoint = (at: Vec): void => {
    if (this.#stamp !== this.#rig.clock.frame) {
      this.#update();
    }
    const place = placeOf(this.#axis, at);
    if (place.along > ZERO) {
      this.#follow(at, place);
    }
    this.#origin.copy(at);
    Geometry.surfMap(this.#rig.head, this.#surface, at);
    this.#wrapAround(at);
    HairPose.clumpPose(this.#rig.head, at, this.#origin);
  };

  readonly #follow = (
    at: Vec,
    place: { readonly along: number; readonly across: number },
  ): void => {
    const axis = this.#axis;
    const table = this.#table;
    const { along, across } = place;
    const position = Math.min(along / axis.step, CLUMP.rows - CLUMP.edge);
    const row = {
      base: Math.floor(position) * CLUMP.stride,
      fraction: position - Math.floor(position),
    };
    const angle = sample(table, { ...row, offset: TWO });
    const beyond = along - Math.min(along, axis.span);
    const bentX =
      sample(table, { ...row, offset: ZERO }) + beyond * Math.cos(angle) - across * Math.sin(angle);
    const bentY =
      sample(table, { ...row, offset: ONE }) + beyond * Math.sin(angle) + across * Math.cos(angle);
    at.set(
      axis.rootX + axis.alongX * bentX + axis.alongY * bentY,
      axis.rootY + axis.alongY * bentX + -axis.alongX * bentY,
    );
  };

  readonly #wrapAround = (at: Vec): void => {
    const wrap = this.#wrap;
    if (wrap.weight <= ZERO) {
      return;
    }
    const { head } = this.#rig;
    const { pose } = head;
    const origin = this.#origin;
    const depth = wrap.depth * head.tune.depth;
    at.set(
      Num.lerp(
        at.x,
        origin.x +
          wrap.center * (pose.cosY - ONE) +
          depth * pose.sinY +
          pose.tilt * (origin.y - head.tiltOrigin),
        wrap.weight,
      ),
      Num.lerp(at.y, Geometry.pitchY(head, origin.y, depth * pose.cosY), wrap.weight),
    );
  };
}
