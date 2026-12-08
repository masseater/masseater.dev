import { Array as Arr, Option, pipe } from "effect";

import { valueNoise } from "#/hash.ts";

import { CORE_RULES, lot, plain, when } from "./lot.ts";
import type { Lot, Rule } from "./lot.ts";
import { CITY } from "./survey.ts";
import type { Survey } from "./survey.ts";
import { GROUND } from "./tile.ts";
import type { District, TileKind } from "./tile.ts";

/** @hime5 tactics-base.zoning.paving */
const PAVING = { concrete: 0.85, plaza: 0.6 } as const;

/** @hime5 tactics-base.zoning.inner */
const INNER = {
  park: 0.66,
  lowrise: 0.3,
  midrise: 0.46,
  far: 30,
  hill: { scale: 0.11, east: 7, south: 3, floor: 0.72 },
  raised: 2,
} as const;

/** @hime5 tactics-base.zoning.outer */
const OUTER = {
  park: 0.7,
  towers: 0.3,
  tall: 56,
  lowrise: 0.3,
  midrise: 0.34,
  dense: 0.1,
} as const;

/** @hime5 tactics-base.zoning.ring */
const RING = { towers: 0.4, midrise: 0.03, dense: 0.22, outskirts: 0.66 } as const;

/** @hime5 tactics-base.zoning.far */
const FAR = {
  thin: 0.56,
  farThin: 0.5,
  fade: 0.25,
  tower: 0.985,
  suburb: 0.3,
  spread: 2,
  farSpread: 3.2,
  jitter: 1.6,
  farJitter: 3,
} as const;

/** @hime5 tactics-base.zoning.full */
const FULL = 1;

const paving = (survey: Survey): TileKind => {
  if (survey.roll > PAVING.concrete) {
    return "concrete";
  }
  if (survey.roll > PAVING.plaza) {
    return "plaza";
  }
  return "asphalt";
};

const block = (survey: Survey, district: District, level: number): Lot => {
  if (district === "open") {
    return lot(paving(survey), { level });
  }
  return lot("roof", { level, district });
};

const innerDistrict = ({ roll: chance, reach }: Survey): District => {
  if (chance < INNER.lowrise) {
    return "lowrise";
  }
  if (reach > INNER.far && chance < INNER.midrise) {
    return "midrise";
  }
  return "open";
};

const innerLevel = ({ spot }: Survey): number => {
  const { hill } = INNER;
  const height = valueNoise(spot.x * hill.scale + hill.east, spot.z * hill.scale + hill.south);
  if (height > hill.floor) {
    return INNER.raised;
  }
  return GROUND;
};

const innerBlock = (survey: Survey): Lot => {
  if (survey.street) {
    return plain("asphalt");
  }
  if (survey.park > INNER.park) {
    return plain("grass");
  }
  return block(survey, innerDistrict(survey), innerLevel(survey));
};

const inner: Rule = (survey) => when(survey.reach < CITY.inner, () => innerBlock(survey));

const highrise = (survey: Survey): District => {
  if (survey.reach > OUTER.tall) {
    return "tower";
  }
  return "midrise";
};

const outerDistrict = (survey: Survey): District => {
  const { roll: chance, skyline, density } = survey;
  if (chance > FULL - OUTER.towers * skyline) {
    return highrise(survey);
  }
  if (chance < OUTER.lowrise) {
    return "lowrise";
  }
  if (chance < OUTER.midrise + OUTER.dense * density) {
    return "midrise";
  }
  return "open";
};

const outerBlock = (survey: Survey): Lot => {
  if (survey.street) {
    return plain("asphalt");
  }
  if (survey.park > OUTER.park) {
    return plain("grass");
  }
  return block(survey, outerDistrict(survey), GROUND);
};

const outer: Rule = (survey) => when(survey.reach <= CITY.disc, () => outerBlock(survey));

const ringDistrict = ({ roll: chance, skyline, suburb }: Survey): District => {
  if (chance > FULL - RING.towers * skyline) {
    return "tower";
  }
  if (chance < RING.midrise + RING.dense * suburb) {
    return "midrise";
  }
  if (chance < RING.outskirts) {
    return "outskirts";
  }
  return "open";
};

const ringLot = (survey: Survey): Lot => {
  if (survey.street) {
    return plain("grass");
  }
  if (survey.park > OUTER.park) {
    return lot("grass", { grove: true });
  }
  return lot("grass", { district: ringDistrict(survey) });
};

const ring: Rule = (survey) => when(survey.reach <= CITY.ring, () => ringLot(survey));

const farDistrict = ({ roll: chance, suburb }: Survey, thin: number): District => {
  if (chance > FAR.tower && suburb > FAR.suburb) {
    return "farTower";
  }
  if (chance < thin) {
    return "outskirts";
  }
  return "open";
};

const far = (survey: Survey): Lot => {
  if (survey.reach > CITY.middle) {
    const fade = ((survey.reach - CITY.middle) / (CITY.edge - CITY.middle)) * FAR.fade;
    return lot("grass", {
      district: farDistrict(survey, FAR.farThin - fade),
      spread: FAR.farSpread,
      jitter: FAR.farJitter,
    });
  }
  return lot("grass", {
    district: farDistrict(survey, FAR.thin),
    spread: FAR.spread,
    jitter: FAR.jitter,
  });
};

/** @hime5 tactics-base.zoning.rules */
const RULES: readonly Rule[] = [...CORE_RULES, inner, outer, ring];

export const lotAt = (survey: Survey): Lot =>
  pipe(
    RULES,
    Arr.findFirst((rule) => rule(survey)),
    Option.getOrElse(() => far(survey)),
  );
