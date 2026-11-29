import { MathUtils } from "three";

const WORD = 4_294_967_296;
const NIBBLE = 16;
const NIBBLES = 8;
const BIT = 2;
const BITS = 4;
const KEEP = 1;
const NEXT = 1;
const START = 0;
const SEED = { x: 374_761_393, y: 668_265_263, mix: 1_274_126_177 } as const;
const SHIFT = { first: 8192, second: 65_536 } as const;
const UNIT = { low: 0, high: 1 } as const;

const unsigned = (value: number): number => (Math.imul(value, KEEP) + WORD) % WORD;

const bitAt = (value: number, bit: number): number => Math.floor(value / BIT ** bit) % BIT;

const nibbleXor = (left: number, right: number): number => {
  let result = START;
  for (let bit = START; bit < BITS; bit += NEXT) {
    result += ((bitAt(left, bit) + bitAt(right, bit)) % BIT) * BIT ** bit;
  }
  return result;
};

const XOR = Uint8Array.from({ length: NIBBLE * NIBBLE }, (_unused, index) =>
  nibbleXor(Math.floor(index / NIBBLE), index % NIBBLE),
);

const nibbleAt = (value: number, place: number): number =>
  Math.floor(value / NIBBLE ** place) % NIBBLE;

const xor = (left: number, right: number): number => {
  let result = START;
  for (let place = START; place < NIBBLES; place += NEXT) {
    const pair = nibbleAt(left, place) * NIBBLE + nibbleAt(right, place);
    result += (XOR.at(pair) ?? START) * NIBBLE ** place;
  }
  return result;
};

const fold = (value: number, shift: number): number => xor(value, Math.floor(value / shift));

export const hash = (x: number, y: number): number => {
  const seeded = unsigned(x * SEED.x + y * SEED.y);
  const mixed = unsigned(Math.imul(fold(seeded, SHIFT.first), SEED.mix));
  return fold(mixed, SHIFT.second) / WORD;
};

const smooth = (value: number): number =>
  MathUtils.smoothstep(value - Math.floor(value), UNIT.low, UNIT.high);

export const valueNoise = (x: number, y: number): number => {
  const left = Math.floor(x);
  const top = Math.floor(y);
  const upper = MathUtils.lerp(hash(left, top), hash(left + NEXT, top), smooth(x));
  const lower = MathUtils.lerp(hash(left, top + NEXT), hash(left + NEXT, top + NEXT), smooth(x));
  return MathUtils.lerp(upper, lower, smooth(y));
};

export type Salt = Readonly<{ columns: number; shift: number; rows: number; lift: number }>;

export const roll = (
  { column, row }: Readonly<{ column: number; row: number }>,
  salt: Salt,
): number => hash(column * salt.columns + salt.shift, row * salt.rows + salt.lift);
