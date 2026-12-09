import {
  Array as Arr,
  Match,
  Number as Num,
  Option,
  Record as Rec,
  String as Str,
  pipe,
} from "effect";

import type { ReceivedInput } from "./recording.ts";

/** @hime5 holons.zoom.wheel-per-pixel */
const WHEEL_PER_PIXEL = 0.0018;

/** @hime5 holons.zoom.pinch-per-pixel */
const PINCH_PER_PIXEL = 0.01;

/** @hime5 holons.zoom.double-click-factor */
const DOUBLE_CLICK_FACTOR = 2.5;

/** @hime5 holons.zoom.button-factor */
const BUTTON_FACTOR = 1.8;

/** @hime5 holons.zoom.min-width */
const MIN_WIDTH = 14;

/** @hime5 holons.zoom.unzoomed */
const UNZOOMED = 1;

/** @hime5 holons.zoom.width-index */
const WIDTH_INDEX = 2;

/** @hime5 holons.zoom.no-width */
const NO_WIDTH = 0;

/** @hime5 holons.zoom.zoom-input */
export type ZoomInput =
  | Readonly<{ kind: "wheel"; deltaY: number; ctrlKey: boolean }>
  | Readonly<{ kind: "dblclick" }>
  | Readonly<{ kind: "zoomIn" }>
  | Readonly<{ kind: "zoomOut" }>
  | Readonly<{ kind: "reset" }>;

const perPixel = (ctrlKey: boolean): number =>
  Match.value(ctrlKey).pipe(
    Match.when(true, () => PINCH_PER_PIXEL),
    Match.orElse(() => WHEEL_PER_PIXEL),
  );

const zoomAfter = (zoom: number, input: ZoomInput, maximum: number): number =>
  Match.value(input).pipe(
    Match.discriminatorsExhaustive("kind")({
      wheel: ({ deltaY, ctrlKey }) => zoom * Math.exp(-deltaY * perPixel(ctrlKey)),
      dblclick: () => zoom * DOUBLE_CLICK_FACTOR,
      zoomIn: () => zoom * BUTTON_FACTOR,
      zoomOut: () => zoom / BUTTON_FACTOR,
      reset: () => UNZOOMED,
    }),
    Num.clamp({ minimum: UNZOOMED, maximum }),
  );

export const expectedZoom = ({
  inputs,
  fullWidth,
}: Readonly<{ inputs: readonly ZoomInput[]; fullWidth: number }>): number =>
  pipe(
    inputs,
    Arr.scan(UNZOOMED, (zoom, input) => zoomAfter(zoom, input, fullWidth / MIN_WIDTH)),
    Arr.lastNonEmpty,
  );

/** @hime5 holons.zoom.buttons */
const BUTTONS: Readonly<Record<string, ZoomInput>> = {
  zin: { kind: "zoomIn" },
  zout: { kind: "zoomOut" },
  zall: { kind: "reset" },
};

const zoomInputOf = (input: ReceivedInput): readonly ZoomInput[] =>
  Match.value(input.type).pipe(
    Match.when("wheel", (): readonly ZoomInput[] => [
      { kind: "wheel", deltaY: input.deltaY, ctrlKey: input.ctrlKey },
    ]),
    Match.when("dblclick", (): readonly ZoomInput[] => [{ kind: "dblclick" }]),
    Match.when("click", () => Arr.fromOption(Rec.get(BUTTONS, input.target))),
    Match.orElse(() => []),
  );

export const zoomInputsOf = (received: readonly ReceivedInput[]): readonly ZoomInput[] =>
  pipe(received, Arr.flatMap(zoomInputOf));

export const widthOf = (viewBox: string): Option.Option<number> =>
  pipe(
    viewBox,
    Str.trim,
    Str.split(/[\s,]+/u),
    Arr.get(WIDTH_INDEX),
    Option.map(Number),
    Option.filter((width) => width > NO_WIDTH),
  );

export const zoomOf = ({
  viewBox,
  fullWidth,
}: Readonly<{ viewBox: string; fullWidth: number }>): Option.Option<number> =>
  pipe(
    widthOf(viewBox),
    Option.map((width) => fullWidth / width),
  );
