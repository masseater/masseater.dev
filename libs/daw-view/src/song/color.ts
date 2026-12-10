import { Option, String as Str, pipe, Number as Num } from "effect";

import type { Tone } from "./song.ts";

/** @hime5 daw-view.color.degrees */
const DEGREES = 360;

/** @hime5 daw-view.color.half-turn */
const HALF_TURN = 180;

/** @hime5 daw-view.color.cube */
const CUBE = 3;

/** @hime5 daw-view.color.channel-max */
const CHANNEL_MAX = 255;

/** @hime5 daw-view.color.dark */
const DARK = 0;

/** @hime5 daw-view.color.light */
const LIGHT = 1;

/** @hime5 daw-view.color.linear-limit */
const LINEAR_LIMIT = 0.0031308;

/** @hime5 daw-view.color.linear-gain */
const LINEAR_GAIN = 12.92;

/** @hime5 daw-view.color.gamma-gain */
const GAMMA_GAIN = 1.055;

/** @hime5 daw-view.color.gamma */
const GAMMA = 2.4;

/** @hime5 daw-view.color.gamma-offset */
const GAMMA_OFFSET = 0.055;

/** @hime5 daw-view.color.hash-seed */
const HASH_SEED = 7;

/** @hime5 daw-view.color.hash-factor */
const HASH_FACTOR = 31;

/** @hime5 daw-view.color.first */
const FIRST = 0;

/** @hime5 daw-view.color.faint-chroma */
const FAINT_CHROMA = 0.45;

/** @hime5 daw-view.color.full-chroma */
const FULL_CHROMA = 1;

/** @hime5 daw-view.color.golden-angle */
const GOLDEN_ANGLE = 137.5;

/** @hime5 daw-view.color.shades */
const SHADES = 3;

/** @hime5 daw-view.color.shade-center */
const SHADE_CENTER = 1;

/** @hime5 daw-view.color.shade-step */
const SHADE_STEP = 0.045;

/** @hime5 daw-view.color.cones */
const CONES = {
  long: { green: 0.3963377774, blue: 0.2158037573 },
  medium: { green: -0.1055613458, blue: -0.0638541728 },
  short: { green: -0.0894841775, blue: -1.291485548 },
} as const;

/** @hime5 daw-view.color.channels */
const CHANNELS = {
  red: { long: 4.0767416621, medium: -3.3077115913, short: 0.2309699292 },
  green: { long: -1.2684380046, medium: 2.6097574011, short: -0.3413193965 },
  blue: { long: -0.0041960863, medium: -0.7034186147, short: 1.707614701 },
} as const;

/** @hime5 daw-view.song.color.oklch */
interface Oklch {
  readonly lightness: number;
  readonly chroma: number;
  readonly hue: number;
}

/** @hime5 daw-view.song.color.tint */
export interface Tint {
  readonly lightness: number;
  readonly chroma: number;
  readonly ink: string;
}

/** @hime5 daw-view.song.color.lab */
interface Lab {
  readonly lightness: number;
  readonly green: number;
  readonly blue: number;
}

/** @hime5 daw-view.song.color.cones */
interface Cones {
  readonly long: number;
  readonly medium: number;
  readonly short: number;
}

const encoded = (linear: number): number => {
  const value = Num.clamp(linear, { minimum: DARK, maximum: LIGHT });
  if (value <= LINEAR_LIMIT) {
    return Math.round(CHANNEL_MAX * LINEAR_GAIN * value);
  }
  return Math.round(CHANNEL_MAX * (GAMMA_GAIN * value ** (LIGHT / GAMMA) - GAMMA_OFFSET));
};

const cone = (lab: Lab, weights: Readonly<{ green: number; blue: number }>): number =>
  (lab.lightness + weights.green * lab.green + weights.blue * lab.blue) ** CUBE;

const channel = (cones: Cones, weights: Cones): number =>
  encoded(weights.long * cones.long + weights.medium * cones.medium + weights.short * cones.short);

const labOf = ({ lightness, chroma, hue }: Oklch): Lab => {
  const angle = (hue * Math.PI) / HALF_TURN;
  return { lightness, green: chroma * Math.cos(angle), blue: chroma * Math.sin(angle) };
};

const oklch = (color: Oklch): string => {
  const lab = labOf(color);
  const cones = {
    long: cone(lab, CONES.long),
    medium: cone(lab, CONES.medium),
    short: cone(lab, CONES.short),
  };
  const red = channel(cones, CHANNELS.red);
  const green = channel(cones, CHANNELS.green);
  const blue = channel(cones, CHANNELS.blue);
  return `rgb(${red},${green},${blue})`;
};

const codeOf = (character: string): number =>
  pipe(
    character,
    Str.codePointAt(FIRST),
    Option.getOrElse(() => FIRST),
  );

export const nameHue = (name: string): number => {
  let hash = HASH_SEED;
  for (const character of name) {
    hash = (hash * HASH_FACTOR + codeOf(character)) % DEGREES;
  }
  return hash;
};

const chromaOf = (tone: Tone): number => {
  if (tone === "faint") {
    return FAINT_CHROMA;
  }
  return FULL_CHROMA;
};

export const trackColor =
  (tint: Tint) =>
  ({ hue, tone }: Readonly<{ hue: number; tone: Tone }>): string => {
    if (tone === "ink") {
      return tint.ink;
    }
    return oklch({ lightness: tint.lightness, chroma: tint.chroma * chromaOf(tone), hue });
  };

export const sampleColor =
  (tint: Tint) =>
  ({ hue, index }: Readonly<{ hue: number; index: number }>): string =>
    oklch({
      lightness: tint.lightness + ((index % SHADES) - SHADE_CENTER) * SHADE_STEP,
      chroma: tint.chroma,
      hue: (hue + index * GOLDEN_ANGLE) % DEGREES,
    });
