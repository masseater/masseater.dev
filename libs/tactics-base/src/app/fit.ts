import { Array as Arr, Option, pipe } from "effect";

export type Fit = Readonly<{ width: number; height: number; zoom: number; aspect: number }>;

const DOT = 2;
const LEAST = 16;
const SLACK = 0.02;
const LIMIT = 4096;
const SHARPEST = 8;
const ONE = 1;

const isEnough = (zoom: number): boolean =>
  globalThis.matchMedia(`(max-resolution: ${(zoom + SLACK) / DOT}dppx)`).matches;

const sharpness = (): number =>
  pipe(
    Arr.range(DOT, SHARPEST),
    Arr.findFirst(isEnough),
    Option.getOrElse(() => SHARPEST),
  );

export const fitTo = (host: HTMLElement, canvas: HTMLCanvasElement): Fit => {
  const width = Math.max(LEAST, Math.round(host.clientWidth / DOT));
  const height = Math.max(LEAST, Math.round(host.clientHeight / DOT));
  const most = Math.floor(LIMIT / Math.max(width, height));
  canvas.style.width = `${width * DOT}px`;
  canvas.style.height = `${height * DOT}px`;
  return {
    width,
    height,
    zoom: Math.max(ONE, Math.min(sharpness(), most)),
    aspect: width / height,
  };
};
