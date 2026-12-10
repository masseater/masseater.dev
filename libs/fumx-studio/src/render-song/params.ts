import type { PlayParam } from "@r_masseater/fumx";
import { Array as Arr, Match, Option, pipe } from "effect";

import { decibels } from "#/dsp/index.ts";
import type { Placement } from "#/studio/index.ts";

/** @hime5 fumx-studio.params.none */
const NONE = 0;

/** @hime5 fumx-studio.params.one */
const ONE = 1;

/** @hime5 fumx-studio.render-song.params.send */
export interface Send {
  readonly bus: string;
  readonly amount: number;
}

const resonanceOf = (resonance: Option.Option<number>): Placement =>
  Option.match(resonance, { onNone: () => ({}), onSome: (given) => ({ resonance: given }) });

const reversalOf = (fromSeconds: Option.Option<number>): NonNullable<Placement["reverse"]> =>
  Option.match(fromSeconds, { onNone: () => ({}), onSome: (from) => ({ from }) });

const lowPassOf = (
  param: Extract<PlayParam, { kind: "lowpass" }>,
): NonNullable<Placement["lowPass"]> =>
  Option.match(param.targetHertz, {
    onNone: () => param.hertz,
    onSome: (to) => ({ from: param.hertz, to }),
  });

const paramPlacement = (param: PlayParam): Placement =>
  Match.value(param).pipe(
    Match.discriminatorsExhaustive("kind")({
      semi: ({ semitones }) => ({ semitones }),
      rate: ({ ratio }) => ({ rate: ratio }),
      amp: ({ ratio }) => ({ gain: ratio }),
      length: ({ seconds }) => ({ duration: seconds }),
      attack: ({ seconds }) => ({ attack: seconds }),
      release: ({ seconds }) => ({ release: seconds }),
      decay: ({ seconds }) => ({ decay: seconds }),
      offset: ({ seconds }) => ({ offset: seconds }),
      highpass: ({ hertz }) => ({ highPass: hertz }),
      lowpass: (given) => ({ lowPass: lowPassOf(given), ...resonanceOf(given.resonance) }),
      gain: (given) => ({ gain: decibels(given.decibels) }),
      pan: ({ amount }) => ({ pan: amount }),
      drive: ({ amount }) => ({ drive: amount }),
      send: () => ({}),
      reverse: ({ fromSeconds }) => ({ reverse: reversalOf(fromSeconds) }),
    }),
  );

const merged = (placement: Placement, added: Placement): Placement => ({
  ...placement,
  ...added,
  gain: (placement.gain ?? ONE) * (added.gain ?? ONE),
  semitones: (placement.semitones ?? NONE) + (added.semitones ?? NONE),
});

export const placementOf =
  (params: readonly PlayParam[]) =>
  (base: Placement): Placement => {
    let placement = base;
    for (const param of params) {
      placement = merged(placement, paramPlacement(param));
    }
    return placement;
  };

export const sendsOf = (params: readonly PlayParam[]): readonly Send[] =>
  pipe(
    params,
    Arr.flatMap((param): readonly Send[] => {
      if (param.kind === "send") {
        return [{ bus: param.bus, amount: param.amount }];
      }
      return [];
    }),
  );
