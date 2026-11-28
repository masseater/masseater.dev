import { TWILOG_ACCOUNTS } from "@masseater.dev/repositories/oauth-targets";
import { Schema } from "effect";

const DATE = /^20\d{6}$/u;

const MIN_LIMIT = 1;

const MAX_LIMIT = 100;

export const DEFAULT_LIMIT = 20;

const Account = Schema.Literals(TWILOG_ACCOUNTS);

const Timeline = Schema.Literals(["tweets", "likes", "bookmarks"]);

const Day = Schema.String.check(Schema.isPattern(DATE));

const Limit = Schema.Int.check(
  Schema.isBetween({ minimum: MIN_LIMIT, maximum: MAX_LIMIT }),
).annotate({
  description: `Posts returned per account per call. Defaults to ${DEFAULT_LIMIT}.`,
});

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
});

export type SearchRequest = typeof SearchInput.Type;

export type UpstreamRequest = Readonly<
  Pick<SearchRequest, "keyword" | "timeline" | "startDate" | "endDate" | "includeRetweets"> & {
    page: number;
  }
>;
