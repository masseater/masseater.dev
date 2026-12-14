import { Number as Num, pipe } from "effect";

/**
 * @hime5 plover.theme.oklch-color
 * @stability experimental
 */
export interface OklchColor {
  readonly lightness: number;
  readonly chroma: number;
  readonly hue: number;
}

/**
 * @hime5 plover.theme.oklab-to-lms
 * @internal
 */
const LMS = {
  la: 0.3963377774,
  lb: 0.2158037573,
  ma: -0.1055613458,
  mb: -0.0638541728,
  sa: -0.0894841775,
  sb: -1.291485548,
} as const;

/** @hime5 plover.theme.lms-to-srgb */
const RGB = {
  rl: 4.0767416621,
  rm: -3.3077115913,
  rs: 0.2309699292,
  gl: -1.2684380046,
  gm: 2.6097574011,
  gs: -0.3413193965,
  bl: -0.0041960863,
  bm: -0.7034186147,
  bs: 1.707614701,
} as const;

/** @hime5 plover.theme.luminance-weights */
const WEIGHT = { red: 0.2126, green: 0.7152, blue: 0.0722 } as const;

/** @hime5 plover.theme.contrast-offset */
const OFFSET = 0.05;

/** @hime5 plover.theme.degrees */
const HALF_TURN = 180;

/** @hime5 plover.theme.cube */
const CUBE = 3;

/** @hime5 plover.theme.digits */
const DIGITS = { chroma: 4, degrees: 2 } as const;

/** @hime5 plover.theme.percent */
const PERCENT = 100;

const clamped = (value: number): number => pipe(value, Num.clamp({ minimum: 0, maximum: 1 }));

/** @internal */
export const luminanceOf = ({ lightness, chroma, hue }: OklchColor): number => {
  const radians = (hue * Math.PI) / HALF_TURN;
  const green = chroma * Math.cos(radians);
  const yellow = chroma * Math.sin(radians);
  const long = (lightness + LMS.la * green + LMS.lb * yellow) ** CUBE;
  const middle = (lightness + LMS.ma * green + LMS.mb * yellow) ** CUBE;
  const short = (lightness + LMS.sa * green + LMS.sb * yellow) ** CUBE;
  const red = clamped(RGB.rl * long + RGB.rm * middle + RGB.rs * short);
  const shownGreen = clamped(RGB.gl * long + RGB.gm * middle + RGB.gs * short);
  const blue = clamped(RGB.bl * long + RGB.bm * middle + RGB.bs * short);
  return WEIGHT.red * red + WEIGHT.green * shownGreen + WEIGHT.blue * blue;
};

/** @internal */
export const contrastOf = (one: OklchColor, other: OklchColor): number => {
  const first = luminanceOf(one);
  const second = luminanceOf(other);
  return (Math.max(first, second) + OFFSET) / (Math.min(first, second) + OFFSET);
};

/** @internal */
export const cssOf = ({ lightness, chroma, hue }: OklchColor): string =>
  `oklch(${(lightness * PERCENT).toFixed(DIGITS.degrees)}% ${chroma.toFixed(DIGITS.chroma)} ${hue.toFixed(DIGITS.degrees)})`;

/** @stability experimental */
export const oklch = (lightness: number, chroma: number, hue: number): OklchColor => ({
  lightness,
  chroma,
  hue,
});
