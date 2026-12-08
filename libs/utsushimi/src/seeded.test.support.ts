/** @hime5 utsushimi.seeded.test.support.modulus */
const MODULUS = 2_147_483_647;

/** @hime5 utsushimi.seeded.test.support.multiplier */
const MULTIPLIER = 16_807;

/** @hime5 utsushimi.seeded.test.support.slot */
const SLOT = 0;

/** @hime5 utsushimi.seeded.test.support.harness-seed */
export const HARNESS_SEED = 20_261_128;

export const seededDraw = (seed: number): (() => number) => {
  const state = new Float64Array([seed]);
  return () => {
    state[SLOT] = ((state[SLOT] ?? seed) * MULTIPLIER) % MODULUS;
    return state[SLOT] / MODULUS;
  };
};
