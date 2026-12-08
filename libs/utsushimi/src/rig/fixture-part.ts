import { Option, pipe } from "effect";

import type { Accessories } from "./accessory.ts";
import type { Frame } from "./frame.ts";
import { PART_DEFAULTS } from "./part.ts";
import type { Part } from "./part.ts";
import type { Phys } from "./phys.ts";
import type { Pins } from "./pins.ts";

/** @hime5 utsushimi.fixture-part.pin-cell */
const PIN_CELL = 40;

const framePart = (frame: Frame): Part => ({
  ...PART_DEFAULTS,
  cell: PIN_CELL,
  deform: frame.apply,
});

const pinPart = (pins: Pins, name: string): Option.Option<Part> =>
  pipe(pins.of(name), Option.map(framePart));

const physPart = (accessories: Accessories, phys: Phys): Part => ({
  ...PART_DEFAULTS,
  ...accessories.piece(phys),
});

/** @hime5 utsushimi.fixture-part.fixture-parts */
export const FixtureParts = { pinPart, physPart };
