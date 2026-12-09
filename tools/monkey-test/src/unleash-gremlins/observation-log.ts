import { Array as Arr, Match, Option, pipe } from "effect";

import { PHASE } from "./observation.ts";
import type { Observation, Phase } from "./observation.ts";

/** @hime5 monkey-test.observation-log.log-item */
export type LogItem =
  | Readonly<{ _tag: "phase"; phase: Phase }>
  | Readonly<{ _tag: "event"; source: Observation["source"]; text: string }>;

/** @hime5 monkey-test.observation-log.step */
type Step = readonly [Phase, Option.Option<Observation>];

const stepOf = (phase: Phase, item: LogItem): Step =>
  Match.value(item).pipe(
    Match.tag("phase", (change): Step => [change.phase, Option.none()]),
    Match.tag("event", ({ source, text }): Step => [phase, Option.some({ phase, source, text })]),
    Match.exhaustive,
  );

export const observationsOf = (items: readonly LogItem[]): readonly Observation[] =>
  pipe(
    items,
    Arr.mapAccum(PHASE.load, stepOf),
    ([, steps]) => steps,
    Arr.flatMap((step) => Option.toArray(step)),
  );
