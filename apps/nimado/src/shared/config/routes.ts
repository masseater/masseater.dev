import { Route } from "@effect/ui";
import { Effect, Schema } from "effect";

const FIRST_PAGE = 1;

const DateText = Schema.String.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/u));

export const SortSchema = Schema.Literals(["youtube", "nico", "youtube-lead", "nico-lead"]);
export const PeriodSchema = Schema.Literals(["all", "1", "7", "30", "custom"]);
export const KindSchema = Schema.Literals(["original", "all"]);

const SORT_DEFAULT = Effect.succeed("youtube" as const);
const PERIOD_DEFAULT = Effect.succeed("all" as const);
const KIND_DEFAULT = Effect.succeed("original" as const);
const QUERY_DEFAULT = Effect.succeed("");
const PAGE_DEFAULT = Effect.succeed(FIRST_PAGE);
const PageNumber = Schema.Int.check(Schema.isGreaterThanOrEqualTo(FIRST_PAGE));

const SEARCH_FIELDS = {
  sort: SortSchema.pipe(Schema.withDecodingDefaultKey(SORT_DEFAULT)),
  period: PeriodSchema.pipe(Schema.withDecodingDefaultKey(PERIOD_DEFAULT)),
  from: Schema.optional(DateText),
  to: Schema.optional(DateText),
  kind: KindSchema.pipe(Schema.withDecodingDefaultKey(KIND_DEFAULT)),
  query: Schema.String.pipe(Schema.withDecodingDefaultKey(QUERY_DEFAULT)),
  page: PageNumber.pipe(Schema.withDecodingDefaultKey(PAGE_DEFAULT)),
};

const RankingSearchSchema = Schema.Struct(SEARCH_FIELDS);

export type RankingSearch = typeof RankingSearchSchema.Type;

/** @stability experimental */
export const AppRoute = Route.union({
  Ranking: Route.make("/", { search: SEARCH_FIELDS }),
  About: Route.make("/about"),
  NotFound: Route.make("/404"),
  Unknown: Route.make("/*"),
});

/** @stability experimental */
export type AppRouteType = typeof AppRoute.Type;

/** @stability experimental */
export const RankingRoute = AppRoute.subset(["Ranking"]);
