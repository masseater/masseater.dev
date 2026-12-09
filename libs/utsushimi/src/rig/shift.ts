import { Option, Record as Rec, pipe } from "effect";

import { ONE, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import { Vec } from "#/vec.ts";

/** @hime5 utsushimi.shift.phys-shape */
export interface PhysShape {
  readonly type: string;
  readonly px: number;
  readonly py: number;
  readonly len: number;
  readonly up: number;
  readonly hw: number;
  readonly rad: number;
  readonly phi: number;
  readonly phi2: number;
  readonly by: number;
  readonly tip: number;
  readonly squash: number;
  readonly pulse: number;
}

/** @hime5 utsushimi.rig.shift.arc */
const ARC = { flat: 1e-4 };

/** @hime5 utsushimi.rig.shift.sprout */
const SPROUT = { stretch: 0.07, thin: 0.5 };

/** @hime5 utsushimi.rig.shift.cloth */
const CLOTH = { phi: 0.7, phiPower: 1.6, tip: 0.5, dropPower: 1.3 };

/** @hime5 utsushimi.rig.shift.jelly */
const JELLY = {
  pulseSquash: 0.01,
  squash: 0.2,
  pulseScale: 0.012,
  topSquash: 0.25,
  topMax: 1.2,
  topPhi: 0.35,
  topPower: 1.6,
  topTip: 0.1,
  topLift: 0.85,
  bottomTip: 0.65,
  bottomPulse: 0.04,
  bottomDrop: 1.1,
  bottomPulseDrop: 0.018,
  dropBase: 0.6,
  dropEdge: 0.4,
};

/** @hime5 utsushimi.rig.shift.arc-vector */
const arc = new Vec();

const rigid = (shape: PhysShape, at: Vec): void => {
  const cos = Math.cos(shape.phi);
  const sin = Math.sin(shape.phi);
  const dx = at.x - shape.px;
  const dy = at.y - shape.py;
  at.set(shape.px + dx * cos - dy * sin, shape.py + dx * sin + dy * cos);
};

const arcOf = (phi: number, curve: number, along: number): Vec => {
  if (Math.abs(curve * along) < ARC.flat) {
    return arc.set(along * Math.sin(phi), along * Math.cos(phi));
  }
  const end = phi + curve * along;
  return arc.set((Math.cos(phi) - Math.cos(end)) / curve, (Math.sin(end) - Math.sin(phi)) / curve);
};

const pendulum = (shape: PhysShape, at: Vec): void => {
  const drop = at.y - shape.py;
  const side = at.x - shape.px;
  if (drop <= ZERO) {
    return;
  }
  const along = Math.min(drop, shape.len);
  const curve = (shape.phi2 - shape.phi) / shape.len;
  const angle = shape.phi + curve * along;
  const bent = arcOf(shape.phi, curve, along);
  const extra = drop - along;
  at.set(
    shape.px + bent.x + extra * Math.sin(angle) + side * Math.cos(angle),
    shape.py + bent.y + extra * Math.cos(angle) - side * Math.sin(angle),
  );
};

const sprout = (shape: PhysShape, at: Vec): void => {
  const dx = at.x - shape.px;
  const dy = at.y - shape.py;
  const stretch = SPROUT.stretch * Math.tanh((shape.by * shape.squash) / SPROUT.stretch);
  const angle =
    shape.phi + (shape.phi2 - shape.phi) * Math.min(Math.hypot(dx, dy) / shape.rad, ONE);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const sx = dx * (ONE - SPROUT.thin * stretch);
  const sy = dy * (ONE + stretch);
  at.set(shape.px + sx * cos - sy * sin, shape.py + sx * sin + sy * cos);
};

const cloth = (shape: PhysShape, at: Vec): void => {
  const along = Num.clamp((at.y - shape.py) / shape.len, ZERO, ONE);
  at.set(
    at.x +
      shape.len *
        (shape.phi * CLOTH.phi * along ** CLOTH.phiPower +
          shape.phi2 * CLOTH.tip * along * along * along),
    at.y + shape.len * shape.by * shape.squash * along ** CLOTH.dropPower,
  );
};

/** @hime5 utsushimi.shift.jelly */
interface Jelly {
  readonly squash: number;
  readonly scale: number;
  readonly pulse: number;
  readonly wave: number;
}

const jellyTop = (shape: PhysShape, at: Vec, jelly: Jelly): void => {
  const along = Math.min((shape.py - at.y) / shape.up, JELLY.topMax);
  at.set(
    shape.px +
      (at.x - shape.px) *
        (jelly.scale -
          JELLY.topSquash * jelly.squash * along -
          JELLY.pulseScale * jelly.pulse * jelly.wave * along) +
      shape.up *
        (shape.phi * JELLY.topPhi * along ** JELLY.topPower +
          (shape.phi2 - shape.phi * shape.tip) *
            JELLY.topTip *
            Math.sin(Math.PI * Math.min(along, ONE))),
    shape.py - (shape.py - at.y) * (ONE + jelly.squash * JELLY.topLift),
  );
};

const jellyBottom = (shape: PhysShape, at: Vec, jelly: Jelly): void => {
  const across = (at.x - shape.px) / shape.hw;
  const along = Math.min((at.y - shape.py) / shape.len, ONE);
  const along2 = along * along;
  at.set(
    shape.px +
      (at.x - shape.px) * jelly.scale +
      shape.len * (shape.phi2 * JELLY.bottomTip * along2) +
      shape.hw * across * (JELLY.bottomPulse * along2) * jelly.pulse * jelly.wave,
    at.y +
      shape.len *
        (shape.by * shape.squash * JELLY.bottomDrop +
          JELLY.bottomPulseDrop * jelly.pulse * jelly.wave) *
        along2 *
        (JELLY.dropBase + JELLY.dropEdge * across * across),
  );
};

const jellyOf = (shape: PhysShape, wave: number): Jelly => {
  const squash = shape.by * shape.squash - JELLY.pulseSquash * shape.pulse * wave;
  return {
    squash,
    scale: ONE - JELLY.squash * squash + JELLY.pulseScale * shape.pulse * wave,
    pulse: shape.pulse,
    wave,
  };
};

const jelly = (shape: PhysShape, at: Vec, pulse: number): void => {
  if (at.y <= shape.py) {
    jellyTop(shape, at, jellyOf(shape, pulse));
    return;
  }
  jellyBottom(shape, at, jellyOf(shape, pulse));
};

/** @hime5 utsushimi.rig.shift.shifts */
const SHIFTS: Readonly<Record<string, (shape: PhysShape, at: Vec) => void>> = {
  rigid,
  pendulum,
  sprout,
  cloth,
};

const shift = (shape: PhysShape, at: Vec, pulse: number): void => {
  pipe(
    SHIFTS,
    Rec.get(shape.type),
    Option.match({
      onNone: () => {
        jelly(shape, at, pulse);
      },
      onSome: (found) => {
        found(shape, at);
      },
    }),
  );
};

/** @hime5 utsushimi.rig.shift.phys-shift */
export const PhysShift = { shift };
