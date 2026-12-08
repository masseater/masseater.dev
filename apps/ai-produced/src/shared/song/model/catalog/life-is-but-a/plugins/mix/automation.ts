import type { Lane } from "@masseater.dev/fumx-studio/daw";
import { SAMPLE_RATE } from "@masseater.dev/fumx-studio/dsp";

import type { Life } from "./context.ts";
import { wallsOf } from "./wall.ts";

/** @hime5 ai-produced.life-is-but-a.plugins.mix.automation.none */
const NONE = 0;

/** @hime5 ai-produced.life-is-but-a.plugins.mix.automation.one */
const ONE = 1;

/** @hime5 ai-produced.life-is-but-a.plugins.mix.automation.steps-per-bar */
const STEPS_PER_BAR = 16;

/** @hime5 ai-produced.life-is-but-a.plugins.mix.automation.control-rate */
const CONTROL_RATE = 16;

/** @hime5 ai-produced.life-is-but-a.plugins.mix.automation.bars */
const BARS = 80;

/** @hime5 ai-produced.life-is-but-a.plugins.mix.automation.lanes */
const LANES = {
  wall: { low: 150, high: 2e4, log: 1, unit: "Hz" },
  gain: { low: 0, high: 1, unit: "" },
  bass: { low: 150, high: 3e3, log: 1, unit: "Hz" },
} as const;

const bassLane = (life: Life, count: number): Float32Array => {
  const lane = new Float32Array(count);
  const span = (life.grid.bar * SAMPLE_RATE) / STEPS_PER_BAR / CONTROL_RATE;
  for (let point = 0; point < count - ONE; point += ONE) {
    let most = 0;
    for (
      let index = Math.floor(point * span);
      index < (point + ONE) * span && index < life.cutoffs.length;
      index += ONE
    ) {
      const value = life.cutoffs[index] ?? NONE;
      if (value > most) {
        most = value;
      }
    }
    lane[point] = most;
  }
  return lane;
};

export const automationOf = (life: Life): Readonly<Record<string, Lane>> => {
  const count = BARS * STEPS_PER_BAR + ONE;
  const walls = wallsOf(life.grid);
  const cutoff = new Float32Array(count);
  const gain = new Float32Array(count);
  for (let point = 0; point < count; point += ONE) {
    const time = (point * life.grid.bar) / STEPS_PER_BAR;
    cutoff[point] = walls.cutoff(time);
    gain[point] = walls.gain(time);
  }
  return {
    "WALL LP": { values: cutoff, ...LANES.wall, shade: true },
    "WALL GAIN": { values: gain, ...LANES.gain },
    "BASS FILTER": { values: bassLane(life, count), ...LANES.bass },
  };
};
