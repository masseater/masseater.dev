import { Array as Arr, Match, Record as Rec, pipe } from "effect";

import type { ZoomInput } from "./zoom.ts";

/** @hime5 holons.sequences.step */
export type Step =
  | Readonly<{ kind: "wheel"; deltaY: number; count: number; gapMs: number }>
  | Readonly<{ kind: "dblclick" }>
  | Readonly<{ kind: "click"; selector: string }>
  | Readonly<{ kind: "settle" }>;

/** @hime5 holons.sequences.sequence */
export type Sequence = Readonly<{ name: string; steps: readonly Step[] }>;

/** @hime5 holons.sequences.pointer */
export const POINTER = { x: 900, y: 450 } as const;

/** @hime5 holons.sequences.viewport */
export const VIEWPORT = { width: 1400, height: 860 } as const;

/** @hime5 holons.sequences.scale */
export type Scale =
  | Readonly<{ kind: "device"; factor: number }>
  | Readonly<{ kind: "emulated"; factor: number }>;

/** @hime5 holons.sequences.scales */
export const SCALES: readonly Scale[] = [
  { kind: "device", factor: 1 },
  { kind: "device", factor: 3 },
  { kind: "emulated", factor: 3 },
];

export const scaleLabelOf = ({ kind, factor }: Scale): string => `DSF ${factor.toString()} ${kind}`;

/** @hime5 holons.sequences.notch */
const NOTCH = 120;

/** @hime5 holons.sequences.fine */
const FINE = 60;

/** @hime5 holons.sequences.notches */
const NOTCHES = 9;

/** @hime5 holons.sequences.fine-steps */
const FINE_STEPS = 30;

/** @hime5 holons.sequences.fast-gap-ms */
const FAST_GAP_MS = 20;

/** @hime5 holons.sequences.slow-gap-ms */
const SLOW_GAP_MS = 250;

/** @hime5 holons.sequences.frame-gap-ms */
const FRAME_GAP_MS = 16;

const notches = (gapMs: number): Sequence => ({
  name: `wheel ${NOTCHES.toString()}x-${NOTCH.toString()} every ${gapMs.toString()}ms`,
  steps: [{ kind: "wheel", deltaY: -NOTCH, count: NOTCHES, gapMs }],
});

/** @hime5 holons.sequences.sequences */
export const SEQUENCES: readonly Sequence[] = [
  notches(FAST_GAP_MS),
  notches(SLOW_GAP_MS),
  {
    name: `wheel ${FINE_STEPS.toString()}x-${FINE.toString()} then ${FINE_STEPS.toString()}x+${FINE.toString()} every ${FRAME_GAP_MS.toString()}ms`,
    steps: [
      { kind: "wheel", deltaY: -FINE, count: FINE_STEPS, gapMs: FRAME_GAP_MS },
      { kind: "wheel", deltaY: FINE, count: FINE_STEPS, gapMs: FRAME_GAP_MS },
    ],
  },
  {
    name: "dblclick, then + and 全体",
    steps: [
      { kind: "dblclick" },
      { kind: "settle" },
      { kind: "click", selector: "#zin" },
      { kind: "settle" },
      { kind: "click", selector: "#zall" },
    ],
  },
];

/** @hime5 holons.sequences.button-inputs */
const BUTTON_INPUTS: Readonly<Record<string, ZoomInput>> = {
  "#zin": { kind: "zoomIn" },
  "#zout": { kind: "zoomOut" },
  "#zall": { kind: "reset" },
};

const inputsOf = (step: Step): readonly ZoomInput[] =>
  Match.value(step).pipe(
    Match.discriminatorsExhaustive("kind")({
      wheel: ({ deltaY, count }): readonly ZoomInput[] =>
        Arr.replicate({ kind: "wheel", deltaY, ctrlKey: false } as const, count),
      dblclick: (): readonly ZoomInput[] => [{ kind: "dblclick" }],
      click: ({ selector }) => pipe(Rec.get(BUTTON_INPUTS, selector), Arr.fromOption),
      settle: () => Arr.empty<ZoomInput>(),
    }),
  );

export const sentInputsOf = (sequence: Sequence): readonly ZoomInput[] =>
  pipe(sequence.steps, Arr.flatMap(inputsOf));
