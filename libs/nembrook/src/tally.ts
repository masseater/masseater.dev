/** @hime5 nembrook.tally.none */
const NONE = 0;

/** @hime5 nembrook.tally.one */
const ONE = 1;

export const sum =
  (length: number) =>
  (value: (index: number) => number): number => {
    let total = NONE;
    for (let index = NONE; index < length; index += ONE) {
      total += value(index);
    }
    return total;
  };

export const count =
  (length: number) =>
  (hit: (index: number) => boolean): number =>
    sum(length)((index) => Number(hit(index)));

export const runs =
  (length: number) =>
  (hit: (index: number) => boolean): number => {
    let total = NONE;
    let inside = false;
    for (let index = NONE; index < length; index += ONE) {
      const now = hit(index);
      total += Number(now && !inside);
      inside = now;
    }
    return total;
  };

export const reach =
  (limit: number) =>
  (fits: (index: number) => boolean): number => {
    let index = NONE;
    while (index < limit && fits(index)) {
      index += ONE;
    }
    return index;
  };

export const ratio = ({ part, whole }: Readonly<{ part: number; whole: number }>): number => {
  if (whole === NONE) {
    return NONE;
  }
  return part / whole;
};

export const rounded =
  (digits: number) =>
  (value: number): number =>
    Number(value.toFixed(digits));
