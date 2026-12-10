import type { Bus, Studio, Grid } from "@masseater.dev/fumx-studio/studio";
import type { Option } from "effect";

/** @hime5 ai-produced.life-is-but-a.context.rack */
export interface Rack {
  readonly get: (name: string) => Bus;
}

/** @hime5 ai-produced.life-is-but-a.context.times */
export interface Times {
  readonly all: () => readonly number[];
}

/** @hime5 ai-produced.life-is-but-a.context.sink */
export interface Sink {
  readonly write: (
    name: string,
    left: Float32Array<ArrayBuffer>,
    right: Float32Array<ArrayBuffer>,
  ) => void;
}

/** @hime5 ai-produced.life-is-but-a.context.impulses */
export interface Impulses {
  readonly left: Float32Array;
  readonly right: Float32Array;
}

/** @hime5 ai-produced.life-is-but-a.context.life */
export interface Life {
  readonly studio: Studio;
  readonly quiet: Studio;
  readonly grid: Grid;
  readonly rack: Rack;
  readonly kicks: Times;
  readonly cutoffs: Float32Array;
  readonly impulses: Impulses;
  readonly tape: Option.Option<Sink>;
}
