import { convolve, SVF, svf, SAMPLE_RATE } from "@masseater.dev/fumx-studio/dsp";
import type { Bus } from "@masseater.dev/fumx-studio/studio";

import type { Impulses, Life } from "./context.ts";
import { LEVEL } from "./levels.ts";
import { shaped } from "./shaping.ts";
import { kept } from "./tone.ts";

/** @hime5 ai-produced.life-is-but-a.plugins.mix.returns.first */
const FIRST = 0;

/** @hime5 ai-produced.life-is-but-a.plugins.mix.returns.delay */
const DELAY = {
  rumble: { kind: SVF.high, cutoff: 300, resonance: 0.7 },
  sixteenths: 3,
  echo: { feedback: 0.46, lowPass: 3600, highPass: 350, cross: 1 },
  plate: 0.3,
  duck: 0.3,
} as const;

/** @hime5 ai-produced.life-is-but-a.plugins.mix.returns.plate */
const PLATE = {
  predelay: 0.018,
  rumble: { kind: SVF.high, cutoff: 280, resonance: 0.7 },
  fizz: { kind: SVF.low, cutoff: 8e3, resonance: 0.7 },
  gain: 0.055,
  duck: 0.45,
} as const;

/** @hime5 ai-produced.life-is-but-a.returns.returning */
export interface Returning {
  readonly main: Bus;
  readonly duck: Float32Array;
}

export const delayReturn =
  (life: Life) =>
  ({ main, duck }: Returning): void => {
    const send = life.rack.get("DELAY SEND");
    shaped(life)((span) => [svf({ ...DELAY.rumble, ...span })])(send);
    const echo = life.studio.delay({
      ...DELAY.echo,
      seconds: life.grid.sixteenth * DELAY.sixteenths,
    })(send);
    life.studio.mix({ into: life.rack.get("PLATE SEND"), gain: DELAY.plate })(echo);
    life.studio.envelope({ envelope: duck, depth: DELAY.duck })(echo);
    kept(life)({ name: "DELAY SEND", level: LEVEL.delay, walled: true })(echo);
    life.studio.mix({ into: main, gain: LEVEL.delay })(echo);
  };

const shifted = (life: Life, channel: Float32Array): Float32Array => {
  const lead = Math.round(PLATE.predelay * SAMPLE_RATE);
  const { frames } = life.studio;
  const moved = new Float32Array(frames);
  moved.set(channel.subarray(FIRST, frames - lead), lead);
  return moved;
};

/** @hime5 ai-produced.life-is-but-a.returns.plate */
export interface Plate {
  readonly send: Bus;
  readonly plate: Bus;
}

export const plateOpened = (life: Life): Plate => {
  const send = life.rack.get("PLATE SEND");
  shaped(life)((span) => [svf({ ...PLATE.rumble, ...span }), svf({ ...PLATE.fizz, ...span })])(
    send,
  );
  return { send, plate: life.studio.bus({}) };
};

export const plateSide =
  (life: Life) =>
  (side: keyof Impulses) =>
  ({ send, plate }: Plate): void => {
    const impulse = life.impulses[side];
    convolve({ impulse, out: plate[side], gain: PLATE.gain })(shifted(life, send[side]));
  };

export const plateClosed =
  (life: Life) =>
  ({ main, duck }: Returning, { plate }: Plate): void => {
    life.studio.envelope({ envelope: duck, depth: PLATE.duck })(plate);
    kept(life)({ name: "PLATE SEND", level: LEVEL.plate, walled: true })(plate);
    life.studio.mix({ into: main, gain: LEVEL.plate })(plate);
  };
