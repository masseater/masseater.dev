import type { DayViews, Meta, PlatformName, Table } from "@masseater.dev/nimado";
import { Array as Arr, Option, Record, pipe } from "effect";

import type { RankingSearch } from "#/config/index.ts";

import { covers, windowOf } from "./period.ts";
import type { Window } from "./period.ts";
import { gains, growth, rank, totals } from "./ranking.ts";
import type { Ranked } from "./ranking.ts";

export type MetaValue = typeof Meta.Type;
export type TableValue = typeof Table.Type;
export type DayValue = typeof DayViews.Type;

/** @hime5 nimado.entries.entries */
export type Entries =
  | Readonly<{ status: "short" }>
  | Readonly<{ status: "success"; entries: readonly Ranked[] }>;

/** @hime5 nimado.entries.day-request */
export type DayRequest = Readonly<{ platform: PlatformName; date: string }>;

/** @hime5 nimado.entries.period */
interface Period {
  readonly window: Option.Option<Window>;
  readonly platforms: readonly PlatformName[];
}

/** @hime5 nimado.entries.platforms */
const PLATFORMS: readonly PlatformName[] = ["nico", "youtube"];

/** @hime5 nimado.entries.pair */
const PAIR = 2;

export const datesOf = (meta: MetaValue): readonly string[] =>
  pipe([...meta.days.nico, ...meta.days.youtube], Arr.dedupe);

export const hasYoutube = (meta: MetaValue): boolean =>
  Arr.isReadonlyArrayNonEmpty(meta.days.youtube);

const periodOf = ({
  meta,
  search,
}: Readonly<{ meta: MetaValue; search: RankingSearch }>): Period => {
  const window = windowOf({ search, dates: datesOf(meta) });
  const platforms = Option.match(window, {
    onNone: (): readonly PlatformName[] => [],
    onSome: (range) =>
      pipe(
        PLATFORMS,
        Arr.filter((platform) => covers({ window: range, dates: meta.days[platform] })),
      ),
  });
  return { window, platforms };
};

const requestsOf = ({ window, platforms }: Period): readonly DayRequest[] =>
  pipe(
    Option.toArray(window),
    Arr.flatMap(({ start, end }) =>
      pipe(
        platforms,
        Arr.flatMap((platform) => [
          { platform, date: start },
          { platform, date: end },
        ]),
      ),
    ),
  );

export const dayRequests = (
  input: Readonly<{ meta: MetaValue; search: RankingSearch }>,
): readonly DayRequest[] => requestsOf(periodOf(input));

const periodEntries = ({
  table,
  platforms,
  days,
}: Readonly<{
  table: TableValue;
  platforms: readonly PlatformName[];
  days: readonly DayValue[];
}>): readonly Ranked[] => {
  const pairs = Arr.zip(platforms, Arr.chunksOf(days, PAIR));
  const counts = Record.fromEntries(
    pipe(
      pairs,
      Arr.map(([platform, [start, end = start]]) => [platform, gains({ start, end })] as const),
    ),
  );
  return growth({
    rows: table,
    nico: Option.getOrElse(Record.get(counts, "nico"), () => ({})),
    youtube: Option.getOrElse(Record.get(counts, "youtube"), () => ({})),
  });
};

export const entriesOf = ({
  meta,
  search,
  table,
  days,
}: Readonly<{
  meta: MetaValue;
  search: RankingSearch;
  table: TableValue;
  days: readonly DayValue[];
}>): Entries => {
  const period = periodOf({ meta, search });
  if (search.period !== "all" && Arr.isReadonlyArrayEmpty(period.platforms)) {
    return { status: "short" };
  }
  const entries = Option.match(period.window, {
    onNone: () => totals(table),
    onSome: () => periodEntries({ table, platforms: period.platforms, days }),
  });
  return {
    status: "success",
    entries: rank({ entries, sort: search.sort, kind: search.kind, query: search.query }),
  };
};
