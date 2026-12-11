import { Platform } from "@masseater.dev/nimado";
import { DateTime, Effect, Option, Schema } from "effect";
import { Route } from "effect/ui";

/** @hime5 nimado.routes.first-page */
const FIRST_PAGE = 1;

const isIsoDate = (value: string): boolean =>
  Option.exists(DateTime.make(value), (time) => DateTime.formatIsoDateUtc(time) === value);

/** @hime5 nimado.routes.date-text */
const DateText = Schema.String.check(
  Schema.makeFilter<string>((value) => isIsoDate(value) || "not a YYYY-MM-DD date"),
);

/** @hime5 nimado.routes.sort-schema */
export const SortSchema = Schema.Enum({
  ...Platform.enums,
  youtubeLead: "youtube-lead",
  nicoLead: "nico-lead",
} as const);

/** @hime5 nimado.routes.period-schema */
export const PeriodSchema = Schema.Enum({
  all: "all",
  one: "1",
  seven: "7",
  thirty: "30",
  custom: "custom",
} as const);

/** @hime5 nimado.routes.kind-schema */
export const KindSchema = Schema.Enum({
  original: "original",
  all: "all",
} as const);

/** @hime5 nimado.routes.sort-default */
const SORT_DEFAULT = Effect.succeed(SortSchema.enums.youtube);

/** @hime5 nimado.routes.period-default */
const PERIOD_DEFAULT = Effect.succeed(PeriodSchema.enums.all);

/** @hime5 nimado.routes.kind-default */
const KIND_DEFAULT = Effect.succeed(KindSchema.enums.original);

/** @hime5 nimado.routes.query-default */
const QUERY_DEFAULT = Effect.succeed("");

/** @hime5 nimado.routes.page-default */
const PAGE_DEFAULT = Effect.succeed(FIRST_PAGE);

/** @hime5 nimado.routes.page-number */
const PageNumber = Schema.Int.check(Schema.isGreaterThanOrEqualTo(FIRST_PAGE));

/** @hime5 nimado.routes.search-fields */
const SEARCH_FIELDS = {
  sort: SortSchema.pipe(Schema.withDecodingDefaultKey(SORT_DEFAULT)),
  period: PeriodSchema.pipe(Schema.withDecodingDefaultKey(PERIOD_DEFAULT)),
  from: Schema.optional(DateText),
  to: Schema.optional(DateText),
  kind: KindSchema.pipe(Schema.withDecodingDefaultKey(KIND_DEFAULT)),
  query: Schema.String.pipe(Schema.withDecodingDefaultKey(QUERY_DEFAULT)),
  page: PageNumber.pipe(Schema.withDecodingDefaultKey(PAGE_DEFAULT)),
};

/** @hime5 nimado.routes.ranking-search-schema */
const RankingSearchSchema = Schema.Struct(SEARCH_FIELDS);

export type RankingSearch = typeof RankingSearchSchema.Type;

/**
 * @hime5 nimado.routes.app-route
 * @stability experimental
 */
export const AppRoute = Route.union({
  Ranking: Route.make("/", { search: SEARCH_FIELDS }),
  About: Route.make("/about"),
  Unknown: Route.make("/*"),
});

/**
 * @hime5 nimado.routes.ranking-route
 * @stability experimental
 */
export const RankingRoute = AppRoute.subset(["Ranking"]);
