const MODULUS = 2_147_483_647;
const MULTIPLIER = 16_807;
const SLOT = 0;

export const HARNESS_SEED = 20_261_128;

export const seededDraw = (seed: number): (() => number) => {
  const state = new Float64Array([seed]);
  return () => {
    state[SLOT] = ((state[SLOT] ?? seed) * MULTIPLIER) % MODULUS;
    return state[SLOT] / MODULUS;
  };
};
