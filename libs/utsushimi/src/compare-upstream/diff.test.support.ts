/** @hime5 utsushimi.diff.test.support.frame */
export interface Frame {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

/** @hime5 utsushimi.diff.test.support.difference */
export interface Difference {
  readonly covered: number;
  readonly mismatched: number;
  readonly ratio: number;
  readonly maxDelta: number;
}

/** @hime5 utsushimi.diff.test.support.frame-pair */
export interface FramePair {
  readonly left: Frame;
  readonly right: Frame;
}

/** @hime5 utsushimi.diff.test.support.channels */
const CHANNELS = 4;

/** @hime5 utsushimi.diff.test.support.alpha */
const ALPHA = 3;

/** @hime5 utsushimi.diff.test.support.none */
const NONE = 0;

/** @hime5 utsushimi.diff.test.support.step */
const STEP = 1;

/** @hime5 utsushimi.diff.test.support.pixel-tolerance */
export const PIXEL_TOLERANCE = 12;

const painted = (data: Uint8ClampedArray, offset: number): boolean =>
  (data[offset + ALPHA] ?? NONE) > NONE;

const deltaAt = ({ left, right }: FramePair, offset: number): number => {
  let delta = NONE;
  for (let channel = NONE; channel < CHANNELS; channel += STEP) {
    const gap = Math.abs(
      (left.data[offset + channel] ?? NONE) - (right.data[offset + channel] ?? NONE),
    );
    delta = Math.max(delta, gap);
  }
  return delta;
};

const ratioOf = (mismatched: number, covered: number): number => {
  if (covered === NONE) {
    return NONE;
  }
  return mismatched / covered;
};

/** @hime5 utsushimi.diff.test.support.tally */
interface Tally {
  readonly covered: number;
  readonly mismatched: number;
  readonly maxDelta: number;
}

/** @hime5 utsushimi.diff.test.support.empty */
const EMPTY: Tally = { covered: NONE, mismatched: NONE, maxDelta: NONE };

const tallyAt = (pair: FramePair, tally: Tally, offset: number): Tally => {
  if (!painted(pair.left.data, offset) && !painted(pair.right.data, offset)) {
    return tally;
  }
  const delta = deltaAt(pair, offset);
  return {
    covered: tally.covered + STEP,
    mismatched: tally.mismatched + Number(delta > PIXEL_TOLERANCE),
    maxDelta: Math.max(tally.maxDelta, delta),
  };
};

export const compareFrames = (pair: FramePair): Difference => {
  const total = Math.min(pair.left.data.length, pair.right.data.length);
  let tally = EMPTY;
  for (let offset = NONE; offset < total; offset += CHANNELS) {
    tally = tallyAt(pair, tally, offset);
  }
  return { ...tally, ratio: ratioOf(tally.mismatched, tally.covered) };
};
