import { Array as Arr, Option, pipe } from "effect";
import { MathUtils } from "three";

/** @hime5 tactics-base.fit.fit */
export type Fit = Readonly<{
  width: number;
  height: number;
  zoom: number;
  aspect: number;
  wide: boolean;
  dot: number;
}>;

/** @hime5 tactics-base.fit.dot */
const DOT = 2;

/** @hime5 tactics-base.fit.least */
const LEAST = 16;

/** @hime5 tactics-base.fit.slack */
const SLACK = 0.02;

/** @hime5 tactics-base.fit.limit */
const LIMIT = 4096;

/** @hime5 tactics-base.fit.sharpest */
const SHARPEST = 8;

/** @hime5 tactics-base.fit.one */
const ONE = 1;

/** @hime5 tactics-base.fit.draft */
const DRAFT = {
  wide: { width: 1440, height: 900 },
  tall: { width: 390, height: 844 },
  least: 0.62,
  most: 1.6,
} as const;

const isEnough = (zoom: number): boolean =>
  globalThis.matchMedia(`(max-resolution: ${(zoom + SLACK) / DOT}dppx)`).matches;

const sharpness = (): number =>
  pipe(
    Arr.range(DOT, SHARPEST),
    Arr.findFirst(isEnough),
    Option.getOrElse(() => SHARPEST),
  );

const typeScale = (host: HTMLElement, wide: boolean): number => {
  if (wide) {
    return Math.min(host.clientWidth / DRAFT.wide.width, host.clientHeight / DRAFT.wide.height);
  }
  return Math.min(host.clientWidth / DRAFT.tall.width, host.clientHeight / DRAFT.tall.height);
};

const dress = (host: HTMLElement, wide: boolean): void => {
  const scale = MathUtils.clamp(typeScale(host, wide), DRAFT.least, DRAFT.most);
  host.style.setProperty("--k", String(scale));
  if (wide) {
    host.dataset["shape"] = "wide";
    return;
  }
  host.dataset["shape"] = "tall";
};

export const fitTo = (host: HTMLElement, canvas: HTMLCanvasElement): Fit => {
  const width = Math.max(LEAST, Math.round(host.clientWidth / DOT));
  const height = Math.max(LEAST, Math.round(host.clientHeight / DOT));
  const most = Math.floor(LIMIT / Math.max(width, height));
  const wide = width >= height;
  canvas.style.width = `${width * DOT}px`;
  canvas.style.height = `${height * DOT}px`;
  dress(host, wide);
  const cappedZoom = Math.min(sharpness(), most);
  return {
    width,
    height,
    zoom: Math.max(ONE, cappedZoom),
    aspect: width / height,
    wide,
    dot: DOT,
  };
};
