import { fieldOf, mute, scoreOf } from "@masseater.dev/fumx-studio/studio";
import type { Bus, Studio, Grid } from "@masseater.dev/fumx-studio/studio";
import { Match, Schema } from "effect";

import automation from "./automation.json";

/** @hime5 ai-produced.life-is-but-a.cuts.place */
const Place = Schema.Struct({ bar: Schema.Finite, step: Schema.Finite });

/** @hime5 ai-produced.life-is-but-a.cuts.cut-schema */
const CutSchema = Schema.Union([
  Schema.Struct({ edit: Schema.Literal("mute"), from: Place, to: Place, fade: Schema.Finite }),
  Schema.Struct({
    edit: Schema.Literal("tapeStop"),
    from: Place,
    to: Place,
    endRate: Schema.Finite,
  }),
  Schema.Struct({
    edit: Schema.Literal("repeat"),
    at: Place,
    sixteenths: Schema.Finite,
    count: Schema.Finite,
    pitch: Schema.optionalKey(Schema.Finite),
  }),
  Schema.Struct({ edit: Schema.Literal("reverse"), at: Place, sixteenths: Schema.Finite }),
  Schema.Struct({
    edit: Schema.Literal("tail"),
    at: Place,
    after: Schema.Finite,
    seconds: Schema.Finite,
    fade: Schema.Finite,
  }),
]);

type Cut = typeof CutSchema.Type;
type Placed = typeof Place.Type;

/** @hime5 ai-produced.cuts.cuts */
const CUTS = scoreOf(Schema.Array(CutSchema))("edits", automation.edits);

/** @hime5 ai-produced.life-is-but-a.cuts.cutting */
export interface Cutting {
  readonly grid: Grid;
  readonly studio: Studio;
  readonly bus: Bus;
}

const spanOf = (
  grid: Grid,
  from: Placed,
  to: Placed,
): Readonly<{ time: number; seconds: number }> => {
  const time = grid.at(from.bar, from.step);
  return { time, seconds: grid.at(to.bar, to.step) - time };
};

const cutterOf = ({ grid, studio, bus }: Cutting): ((cut: Cut) => void) =>
  Match.type<Cut>().pipe(
    Match.discriminatorsExhaustive("edit")({
      mute: ({ from, to, fade }) => {
        mute(studio.desk)({ bus, ...spanOf(grid, from, to), fade });
      },
      tapeStop: ({ from, to, endRate }) => {
        studio.tapeStop({ bus, ...spanOf(grid, from, to), endRate });
      },
      repeat: ({ at, sixteenths, count, pitch }) => {
        studio.repeat({
          bus,
          time: grid.at(at.bar, at.step),
          seconds: grid.sixteenth * sixteenths,
          count,
          ...fieldOf("pitch")(pitch),
        });
      },
      reverse: ({ at, sixteenths }) => {
        studio.reverse({
          bus,
          time: grid.at(at.bar, at.step),
          seconds: grid.sixteenth * sixteenths,
        });
      },
      tail: ({ at, after, seconds, fade }) => {
        mute(studio.desk)({ bus, time: grid.at(at.bar, at.step) + after, seconds, fade });
      },
    }),
  );

export const cutUp = (cutting: Cutting): void => {
  const cut = cutterOf(cutting);
  for (const edit of CUTS) {
    cut(edit);
  }
};
