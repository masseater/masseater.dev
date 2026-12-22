import { twilogAccounts } from "@masseater.dev/repositories/oauth-targets";
import { DateTime, Option, Schema, String as Str, pipe } from "effect";

/** @hime5 twilog-mcp.search-input.date */
const DATE = /^(?<year>20\d{2})(?<month>\d{2})(?<day>\d{2})$/u;

/** @hime5 twilog-mcp.search-input.min-limit */
const MIN_LIMIT = 1;

/** @hime5 twilog-mcp.search-input.max-limit */
const MAX_LIMIT = 100;

/** @hime5 twilog-mcp.search-input.default-limit */
export const DEFAULT_LIMIT = 20;

/** @hime5 twilog-mcp.search-input.account */
const Account = Schema.Literals(twilogAccounts());

/** @hime5 twilog-mcp.search-input.timeline */
const Timeline = Schema.Literals(["tweets", "likes", "bookmarks"]);

const isoOf = (text: string): string => pipe(text, Str.replace(DATE, "$<year>-$<month>-$<day>"));

const isCalendarDay = (text: string): boolean =>
  DATE.test(text) &&
  pipe(
    DateTime.make(`${isoOf(text)}T00:00:00Z`),
    Option.exists((time) => DateTime.formatIsoDateUtc(time) === isoOf(text)),
  );

/** @hime5 twilog-mcp.search-input.day */
const Day = Schema.String.check(
  Schema.makeFilter((text: string) => isCalendarDay(text) || `"${text}" is not a day in YYYYMMDD`),
);

/** @hime5 twilog-mcp.search-input.ordered */
const ordered = Schema.makeFilter(
  ({ startDate, endDate }: Readonly<{ startDate?: string; endDate?: string }>) =>
    pipe(
      Option.all([Option.fromUndefinedOr(startDate), Option.fromUndefinedOr(endDate)]),
      Option.match({ onNone: () => true, onSome: ([start, end]) => start <= end }),
    ) || "endDate must be the same day as startDate or later",
);

/** @hime5 twilog-mcp.search-input.limit */
const Limit = Schema.Int.check(
  Schema.isBetween({ minimum: MIN_LIMIT, maximum: MAX_LIMIT }),
).annotate({
  description: `Posts returned per account per call. Defaults to ${DEFAULT_LIMIT}.`,
});

/** @hime5 twilog-mcp.search-input.search-input */
export const SearchInput = Schema.Struct({
  accounts: Schema.optionalKey(
    Schema.Array(Account).annotate({
      description:
        "X accounts to search, by handle. Omit to search every linked account. isSelf marks the account's own posts. If a result's status is login, ask the owner to open loginUrl and sign in to Togetter as that account.",
    }),
  ),
  keyword: Schema.optionalKey(
    Schema.String.annotate({
      description:
        "Space-separated keywords combined with OR. Spelling variants are not merged, so list each variant.",
    }),
  ),
  timeline: Schema.optionalKey(
    Timeline.annotate({ description: "Which timeline to read. Defaults to tweets." }),
  ),
  limit: Schema.optionalKey(Limit),
  cursor: Schema.optionalKey(
    Schema.String.annotate({
      description:
        "The nextCursor of the previous call, to read the posts after it. Repeat the other fields unchanged.",
    }),
  ),
  detail: Schema.optionalKey(
    Schema.Literals(["concise", "full"]).annotate({
      description:
        "concise returns the text, date, link and author of each post. full adds the author's name, images and whether it is the account's own post. Defaults to concise.",
    }),
  ),
  startDate: Schema.optionalKey(
    Day.annotate({ description: "First day to include, as YYYYMMDD." }),
  ),
  endDate: Schema.optionalKey(Day.annotate({ description: "Last day to include, as YYYYMMDD." })),
  includeRetweets: Schema.optionalKey(
    Schema.Boolean.annotate({ description: "Include retweets. Defaults to false." }),
  ),
}).check(ordered);

export type SearchRequest = typeof SearchInput.Type;

/** @hime5 twilog-mcp.search-posts.search-input.upstream-request */
export type UpstreamRequest = Readonly<
  Pick<SearchRequest, "keyword" | "timeline" | "startDate" | "endDate" | "includeRetweets"> & {
    page: number;
  }
>;
