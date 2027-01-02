import { Array as Arr, Effect, Option, Record as Rec, Schema, pipe } from "effect";

import type { Database } from "#/db/index.server.ts";
import { READ_RECORD } from "#/db/index.ts";
import type { StorageFailed } from "#/db/index.ts";
import { scanAll, valuesOf } from "#/life-record/index.server.ts";
import type { LifeEntry } from "#/life-record/index.server.ts";
import { AGGREGATE, AGGREGATES, stringAt, isDayPrecise } from "#/life-record/index.ts";
import type { Aggregate } from "#/life-record/index.ts";

import type { StatEvent } from "./life-daily.ts";
import type { StatsData } from "./life-stats.ts";

const isAggregate = Schema.is(Schema.Literals(AGGREGATES));

const statEventOf = ({ row, body }: LifeEntry): Option.Option<StatEvent> => {
  const at = stringAt("at")(body);
  const event = { kind: row.label, day: row.dayEnd, values: valuesOf(body) };
  return pipe(
    stringAt("until")(body),
    Option.orElse(() => at),
    Option.filter(isDayPrecise),
    Option.as(event),
  );
};

const statEventsOf = (entries: readonly LifeEntry[]): readonly StatEvent[] =>
  pipe(entries, Arr.map(statEventOf), Arr.getSomes);

const aggregateOf = (entry: LifeEntry): Aggregate =>
  pipe(
    Rec.get(entry.body, "aggregate"),
    Option.filter(isAggregate),
    Option.getOrElse((): Aggregate => AGGREGATE.sum),
  );

/** @hime5 watashi-mcp.life-stats-data.server.load-stats-data */
export const loadStatsData: Effect.Effect<StatsData, StorageFailed, Database> = Effect.all(
  {
    events: scanAll([READ_RECORD.lifeEvent]).pipe(Effect.map(statEventsOf)),
    aggregates: scanAll([READ_RECORD.metricDefinition]).pipe(
      Effect.map((entries) =>
        Rec.fromIterableWith(entries, (entry) => [entry.row.label, aggregateOf(entry)]),
      ),
    ),
  },
  { concurrency: 1 },
);
