import { reasonOf } from "@r_masseater/quinvaro";
import { Option } from "effect";

import { EMPTY_TAKE, sessionOf } from "#/song/index.ts";
import type { NoteEvent, Structure, Session } from "#/song/index.ts";

import type { Shade } from "./mix.ts";
import { UNMIXED, heardIn, toggled } from "./mixing.ts";
import type { Change, Mixing } from "./mixing.ts";
import type { Size } from "./pen.ts";
import { layoutOf } from "./roll-layout.ts";
import type { RollLayout } from "./roll-layout.ts";
import type { Theme } from "./theme.ts";

/** @hime5 daw-view.model.none */
const NONE = 0;

/** @hime5 daw-view.model.one */
const ONE = 1;

/** @hime5 daw-view.model.default-scale */
const DEFAULT_SCALE = 12;

/** @hime5 daw-view.model.default-bars */
const DEFAULT_BARS = 4;

/** @hime5 daw-view.model.phase */
export type Phase =
  | { readonly status: "loading"; readonly label: string; readonly share: number }
  | { readonly status: "ready"; readonly seconds: number }
  | { readonly status: "failed"; readonly message: string };

/** @hime5 daw-view.model.metrics */
export interface Metrics {
  readonly ratio: number;
  readonly heads: number;
  readonly arrange: Size;
  readonly roll: Size;
}

/** @hime5 daw-view.model */
export interface Model {
  readonly session: Session;
  readonly mixing: Mixing;
  readonly layout: RollLayout;
  readonly shades: readonly Shade[];
  readonly selected: Option.Option<string>;
  readonly hover: Option.Option<NoteEvent>;
  readonly follow: boolean;
  readonly scale: number;
  readonly fit: boolean;
  readonly rollBars: number;
  readonly quiet: number;
  readonly peaks: Float32Array;
  readonly phase: Phase;
  readonly theme: Theme;
  readonly metrics: Metrics;
}

export const settled = (model: Model): Model => {
  const session = heardIn(model.mixing)(model.session);
  return {
    ...model,
    session,
    layout: layoutOf({ session, selected: model.selected, height: model.metrics.roll.height }),
  };
};

const remixedBy =
  (next: (mixing: Mixing) => Mixing) =>
  (model: Model): Model =>
    settled({ ...model, mixing: next(model.mixing) });

export const mixedWith = (mixing: Mixing): ((model: Model) => Model) => remixedBy(() => mixing);

export const failedBy =
  (cause: unknown): ((model: Model) => Model) =>
  (model) => ({ ...model, phase: { status: "failed", message: reasonOf(cause) } });

export const unmixed: (model: Model) => Model = mixedWith(UNMIXED);

export const flippedBy = (change: Change): ((model: Model) => Model) => remixedBy(toggled(change));

/** @hime5 daw-view.model.empty */
const EMPTY: Size = { width: NONE, height: NONE };

export const initialModel =
  (structure: Structure) =>
  (theme: Theme): Model => {
    const session = sessionOf(structure)(EMPTY_TAKE);
    return {
      session,
      mixing: UNMIXED,
      layout: layoutOf({ session, selected: Option.none(), height: NONE }),
      shades: [],
      selected: Option.none(),
      hover: Option.none(),
      follow: true,
      scale: DEFAULT_SCALE,
      fit: true,
      rollBars: DEFAULT_BARS,
      quiet: NONE,
      peaks: new Float32Array(NONE),
      phase: { status: "loading", label: "samples", share: NONE },
      theme,
      metrics: { ratio: ONE, heads: NONE, arrange: EMPTY, roll: EMPTY },
    };
  };
