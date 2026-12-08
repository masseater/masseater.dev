/** @hime5 tactics-base.flame.flame */
const FLAME = { burst: 1.5, steady: 1, beats: 2, ticks: 10 } as const;

/** @hime5 tactics-base.flame.even */
const EVEN = 0;

export const flameOf = (time: number): number => {
  if (Math.floor(time * FLAME.ticks) % FLAME.beats === EVEN) {
    return FLAME.steady;
  }
  return FLAME.burst;
};
