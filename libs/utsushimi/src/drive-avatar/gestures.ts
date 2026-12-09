import { HALF, ONE, TAU, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";

import type { Swing } from "./script.ts";

/** @hime5 utsushimi.gestures.motion */
export interface Motion {
  readonly yaw: number;
  readonly pitch: number;
  readonly roll: number;
  readonly bodyY: number;
  readonly gazeX: number;
  readonly gazeY: number;
}

/** @hime5 utsushimi.gestures.still */
export const STILL: Motion = {
  yaw: ZERO,
  pitch: ZERO,
  roll: ZERO,
  bodyY: ZERO,
  gazeX: ZERO,
  gazeY: ZERO,
};

/** @hime5 utsushimi.gestures.gesture */
const GESTURE = {
  nodDecay: 0.7,
  nodSink: 0.3,
  hopSeconds: 0.3,
  hopRise: 16,
  hopPitch: 8,
  hopLand: 1.7,
  hopBounce: 5,
  hopBounceSpan: 0.7,
  laughIn: 0.12,
  laughOutFrom: 0.6,
  laughRate: 4.4,
  laughBounce: 6,
  laughPitch: 10,
  laughWave: 4,
  laughRoll: 1.5,
  laughRollRate: 1.1,
  spinIn: 0.4,
  spinOut: 0.5,
  spinRate: 0.85,
  spinYaw: 11,
  spinPitch: 12,
  spinRoll: 8,
  spinRollPhase: 1.1,
  spinEyes: 1.7,
  spinGazeX: 0.35,
  spinGazeY: 0.3,
};

const add = (base: Motion, extra: Motion): Motion => ({
  yaw: base.yaw + extra.yaw,
  pitch: base.pitch + extra.pitch,
  roll: base.roll + extra.roll,
  bodyY: base.bodyY + extra.bodyY,
  gazeX: base.gazeX + extra.gazeX,
  gazeY: base.gazeY + extra.gazeY,
});

const nod = (swing: Swing, elapsed: number): Motion => {
  const beat = elapsed / swing.period;
  if (beat >= swing.count) {
    return STILL;
  }
  const amount = (HALF - HALF * Math.cos(TAU * beat)) * GESTURE.nodDecay ** Math.floor(beat);
  return { ...STILL, pitch: -(swing.amp * amount), bodyY: -(GESTURE.nodSink * swing.amp * amount) };
};

const shake = (swing: Swing, elapsed: number): Motion => {
  const beat = elapsed / swing.period;
  if (beat >= swing.count) {
    return STILL;
  }
  return { ...STILL, yaw: swing.amp * Math.sin(TAU * beat) * (ONE - beat / swing.count) };
};

const hop = (size: number, elapsed: number): Motion => {
  const beat = elapsed / GESTURE.hopSeconds;
  if (beat < ONE) {
    return {
      ...STILL,
      bodyY: GESTURE.hopRise * size * Math.sin(Math.PI * beat),
      pitch: GESTURE.hopPitch * size * Math.sin(Math.PI * beat),
    };
  }
  if (beat < GESTURE.hopLand) {
    return {
      ...STILL,
      bodyY: GESTURE.hopBounce * size * Math.sin((Math.PI * (beat - ONE)) / GESTURE.hopBounceSpan),
    };
  }
  return STILL;
};

const laugh = (length: number, elapsed: number): Motion => {
  const beat = elapsed / length;
  if (beat >= ONE) {
    return STILL;
  }
  const amount =
    Num.sstep(ZERO, GESTURE.laughIn, beat) * (ONE - Num.sstep(GESTURE.laughOutFrom, ONE, beat));
  const wave = Math.sin(TAU * GESTURE.laughRate * elapsed);
  return {
    ...STILL,
    bodyY: GESTURE.laughBounce * amount * Math.abs(wave),
    pitch: amount * (GESTURE.laughPitch + GESTURE.laughWave * wave),
    roll: GESTURE.laughRoll * amount * Math.sin(TAU * GESTURE.laughRollRate * elapsed),
  };
};

const spin = (length: number, elapsed: number): Motion => {
  if (elapsed >= length) {
    return STILL;
  }
  const amount =
    Num.sstep(ZERO, GESTURE.spinIn, elapsed) *
    (ONE - Num.sstep(length - GESTURE.spinOut, length, elapsed));
  const phase = TAU * GESTURE.spinRate * elapsed;
  return {
    yaw: GESTURE.spinYaw * amount * Math.sin(phase),
    pitch: GESTURE.spinPitch * amount * Math.cos(phase),
    roll: GESTURE.spinRoll * amount * Math.sin(phase + GESTURE.spinRollPhase),
    bodyY: ZERO,
    gazeX: -GESTURE.spinGazeX * amount * Math.sin(phase * GESTURE.spinEyes),
    gazeY: GESTURE.spinGazeY * amount * Math.cos(phase * GESTURE.spinEyes),
  };
};

/** @hime5 utsushimi.gestures.gestures */
export const Gestures = { nod, shake, hop, laugh, spin };

/** @hime5 utsushimi.gestures.motions */
export const Motions = { add };
